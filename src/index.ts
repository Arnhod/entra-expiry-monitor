import { loadConfig } from './config';
import { getAppRegistrations } from './graph';
import { checkExpiryDates } from './checker';
import { sendTeamsNotification } from './teams';

async function main(): Promise<void> {
  console.log('=== Entra ID Expiry Monitor ===');
  console.log(`Started: ${new Date().toLocaleString('nb-NO')}\n`);

  const config = loadConfig();

  console.log('Fetching app registrations from Microsoft Graph...');
  const apps = await getAppRegistrations(config);
  console.log(`Found ${apps.length} app registration(s) with credentials.\n`);

  const alerts = checkExpiryDates(apps, config);

  if (alerts.length === 0) {
    console.log('✅ All credentials are OK. No alerts to send.');
    return;
  }

  console.log(`Found ${alerts.length} credential(s) requiring attention:`);
  for (const alert of alerts) {
    console.log(
      `  [${alert.level.toUpperCase()}] ${alert.app.displayName} – ` +
        `${alert.credential.displayName ?? alert.credential.type} – ` +
        `${alert.daysRemaining} days remaining`
    );
  }

  console.log('\nSending Teams notification...');
  await sendTeamsNotification(alerts, config);

  console.log('\n✅ Done.');
}

main().catch((error: Error) => {
  console.error('Fatal error:', error.message);
  process.exit(1);
});
