import * as dotenv from 'dotenv';

dotenv.config();

export interface Config {
  azure: {
    tenantId: string;
    clientId: string;
    clientSecret: string;
  };
  teams: {
    webhookUrl: string;
  };
  alertDays: {
    warning: number;
    critical: number;
  };
  excludeAppIds: string[];
}

function requireEnv(key: string): string {
  const value = process.env[key];
  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}

export function loadConfig(): Config {
  return {
    azure: {
      tenantId: requireEnv('AZURE_TENANT_ID'),
      clientId: requireEnv('AZURE_CLIENT_ID'),
      clientSecret: requireEnv('AZURE_CLIENT_SECRET'),
    },
    teams: {
      webhookUrl: requireEnv('TEAMS_WEBHOOK_URL'),
    },
    alertDays: {
      warning: parseInt(process.env.ALERT_DAYS_WARNING ?? '30', 10),
      critical: parseInt(process.env.ALERT_DAYS_CRITICAL ?? '7', 10),
    },
    excludeAppIds: (process.env.EXCLUDE_APP_IDS ?? '')
      .split(',')
      .map((id) => id.trim())
      .filter(Boolean),
  };
}
