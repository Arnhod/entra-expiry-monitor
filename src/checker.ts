import type { AppRegistration, AppCredential } from './graph';
import type { Config } from './config';

export type AlertLevel = 'expired' | 'critical' | 'warning';

// Alert is sent once when daysRemaining crosses each of these milestones
const ALERT_MILESTONES = [30, 14, 7, 1];

export interface ExpiryAlert {
  app: AppRegistration;
  credential: AppCredential;
  daysRemaining: number;
  level: AlertLevel;
  expiryDate: Date;
  activeThreshold: number; // -1 = expired, else the milestone (1, 7, 14, 30)
}

// Returns the current active milestone, or null if no alert is needed.
// Example: daysRemaining=25 → threshold=30 (just crossed 30-day mark)
//          daysRemaining=6  → threshold=7  (just crossed 7-day mark)
//          daysRemaining=0  → threshold=-1 (expired)
export function getActiveThreshold(daysRemaining: number): number | null {
  if (daysRemaining <= 0) return -1;

  // Find the lowest milestone that daysRemaining has not yet passed
  const crossed = ALERT_MILESTONES.filter((m) => daysRemaining <= m);
  if (crossed.length === 0) return null;
  return Math.min(...crossed);
}

function getAlertLevel(daysRemaining: number, config: Config): AlertLevel {
  if (daysRemaining <= 0) return 'expired';
  if (daysRemaining <= config.alertDays.critical) return 'critical';
  return 'warning';
}

export function checkExpiryDates(
  apps: AppRegistration[],
  config: Config
): ExpiryAlert[] {
  const alerts: ExpiryAlert[] = [];
  const now = new Date();

  for (const app of apps) {
    for (const credential of app.credentials) {
      if (!credential.endDateTime) continue;

      const expiryDate = new Date(credential.endDateTime);
      const daysRemaining = Math.floor(
        (expiryDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
      );

      const activeThreshold = getActiveThreshold(daysRemaining);
      if (activeThreshold === null) continue;

      alerts.push({
        app,
        credential,
        daysRemaining,
        level: getAlertLevel(daysRemaining, config),
        expiryDate,
        activeThreshold,
      });
    }
  }

  return alerts.sort((a, b) => a.daysRemaining - b.daysRemaining);
}
