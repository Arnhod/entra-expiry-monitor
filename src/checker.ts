import type { AppRegistration, AppCredential } from './graph';
import type { Config } from './config';

export type AlertLevel = 'expired' | 'critical' | 'warning';

export interface ExpiryAlert {
  app: AppRegistration;
  credential: AppCredential;
  daysRemaining: number;
  level: AlertLevel;
  expiryDate: Date;
}

function getAlertLevel(daysRemaining: number, config: Config): AlertLevel | null {
  if (daysRemaining < 0) return 'expired';
  if (daysRemaining <= config.alertDays.critical) return 'critical';
  if (daysRemaining <= config.alertDays.warning) return 'warning';
  return null;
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

      const level = getAlertLevel(daysRemaining, config);
      if (!level) continue;

      alerts.push({ app, credential, daysRemaining, level, expiryDate });
    }
  }

  // Sort: expired first, then fewest days remaining
  return alerts.sort((a, b) => a.daysRemaining - b.daysRemaining);
}
