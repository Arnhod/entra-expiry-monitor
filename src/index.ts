import { loadConfig } from './config';
import { getAppRegistrations } from './graph';
import { checkExpiryDates, getActiveThreshold } from './checker';
import { sendTeamsNotification } from './teams';
import { loadState, saveState, pruneState, getStateKey } from './state';
import type { ExpiryAlert } from './checker';

async function main(): Promise<void> {
  console.log('=== Entra ID Expiry Monitor ===');
  console.log(`Started: ${new Date().toLocaleString('nb-NO')}\n`);

  const config = loadConfig();

  console.log('Fetching app registrations from Microsoft Graph...');
  const apps = await getAppRegistrations(config);
  console.log(`Found ${apps.length} app registration(s) with credentials.\n`);

  const allAlerts = checkExpiryDates(apps, config);

  if (allAlerts.length === 0) {
    console.log('✅ All credentials are OK. No alerts to send.');
    return;
  }

  // Load notification state to avoid duplicate alerts
  const state = loadState();

  // Filter to only alerts we haven't notified about at this milestone yet
  const newAlerts: ExpiryAlert[] = [];
  for (const alert of allAlerts) {
    const key = getStateKey(alert.app.appId, alert.credential.keyId, alert.activeThreshold);
    if (!state[key]) {
      newAlerts.push(alert);
    } else {
      console.log(
        `Skipping (already notified at ${alert.activeThreshold}d threshold): ` +
          `${alert.app.displayName} – ${alert.credential.displayName ?? alert.credential.type}`
      );
    }
  }

  if (newAlerts.length === 0) {
    console.log('\n✅ No new alerts to send (all already notified at current milestones).');
  } else {
    console.log(`\nFound ${newAlerts.length} new alert(s) to send:`);
    for (const alert of newAlerts) {
      console.log(
        `  [${alert.level.toUpperCase()}] ${alert.app.displayName} – ` +
          `${alert.credential.displayName ?? alert.credential.type} – ` +
          `${alert.daysRemaining} days remaining (threshold: ${alert.activeThreshold}d)`
      );
    }

    console.log('\nSending Teams notification...');
    await sendTeamsNotification(newAlerts, config);

    // Record that we've notified for each new alert
    for (const alert of newAlerts) {
      const key = getStateKey(alert.app.appId, alert.credential.keyId, alert.activeThreshold);
      state[key] = {
        notifiedAt: new Date().toISOString(),
        threshold: alert.activeThreshold,
        appName: alert.app.displayName,
        credentialName: alert.credential.displayName,
      };
    }
  }

  // Build set of all currently active state keys to prune stale entries
  const activeKeys = new Set(
    allAlerts.map((a) => getStateKey(a.app.appId, a.credential.keyId, a.activeThreshold))
  );
  const prunedState = pruneState(state, activeKeys);
  saveState(prunedState);

  console.log('\n✅ Done.');
}

main().catch((error: Error) => {
  console.error('Fatal error:', error.message);
  process.exit(1);
});
