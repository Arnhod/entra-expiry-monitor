import axios from 'axios';
import type { ExpiryAlert, AlertLevel } from './checker';
import type { Config } from './config';

const LEVEL_COLORS: Record<AlertLevel, string> = {
  expired: 'Attention',
  critical: 'Attention',
  warning: 'Warning',
};

const LEVEL_LABELS: Record<AlertLevel, string> = {
  expired: '🔴 UTLØPT',
  critical: '🟠 KRITISK',
  warning: '🟡 ADVARSEL',
};

function formatDate(date: Date): string {
  return date.toLocaleDateString('nb-NO', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

function formatDaysRemaining(daysRemaining: number): string {
  if (daysRemaining < 0) {
    return `Utløpt for ${Math.abs(daysRemaining)} dager siden`;
  }
  if (daysRemaining === 0) return 'Utløper I DAG';
  if (daysRemaining === 1) return '1 dag igjen';
  return `${daysRemaining} dager igjen`;
}

function buildAdaptiveCard(alerts: ExpiryAlert[]): object {
  const expired = alerts.filter((a) => a.level === 'expired').length;
  const critical = alerts.filter((a) => a.level === 'critical').length;
  const warning = alerts.filter((a) => a.level === 'warning').length;

  const summaryParts: string[] = [];
  if (expired > 0) summaryParts.push(`${expired} utløpt`);
  if (critical > 0) summaryParts.push(`${critical} kritisk`);
  if (warning > 0) summaryParts.push(`${warning} advarsel`);
  const summary = summaryParts.join(' · ');

  const tableRows = alerts.map((alert) => ({
    type: 'TableRow',
    cells: [
      {
        type: 'TableCell',
        items: [
          {
            type: 'TextBlock',
            text: LEVEL_LABELS[alert.level],
            wrap: true,
            size: 'Small',
          },
        ],
      },
      {
        type: 'TableCell',
        items: [
          {
            type: 'TextBlock',
            text: alert.app.displayName,
            wrap: true,
            weight: 'Bolder',
            size: 'Small',
          },
        ],
      },
      {
        type: 'TableCell',
        items: [
          {
            type: 'TextBlock',
            text: alert.credential.displayName || `(${alert.credential.type})`,
            wrap: true,
            size: 'Small',
          },
        ],
      },
      {
        type: 'TableCell',
        items: [
          {
            type: 'TextBlock',
            text: alert.credential.type === 'secret' ? '🔑 Secret' : '📜 Sertifikat',
            wrap: true,
            size: 'Small',
          },
        ],
      },
      {
        type: 'TableCell',
        items: [
          {
            type: 'TextBlock',
            text: formatDaysRemaining(alert.daysRemaining),
            wrap: true,
            color: LEVEL_COLORS[alert.level],
            weight: alert.level !== 'warning' ? 'Bolder' : 'Default',
            size: 'Small',
          },
        ],
      },
      {
        type: 'TableCell',
        items: [
          {
            type: 'TextBlock',
            text: formatDate(alert.expiryDate),
            wrap: true,
            size: 'Small',
          },
        ],
      },
      {
        type: 'TableCell',
        items: [
          {
            type: 'TextBlock',
            text: alert.app.owners.length > 0 ? alert.app.owners.join(', ') : 'Ingen eier',
            wrap: true,
            isSubtle: true,
            size: 'Small',
          },
        ],
      },
    ],
  }));

  return {
    type: 'message',
    attachments: [
      {
        contentType: 'application/vnd.microsoft.card.adaptive',
        content: {
          $schema: 'http://adaptivecards.io/schemas/adaptive-card.json',
          type: 'AdaptiveCard',
          version: '1.5',
          body: [
            {
              type: 'TextBlock',
              text: '🔐 Entra ID – Utløpende credentials',
              size: 'Large',
              weight: 'Bolder',
            },
            {
              type: 'ColumnSet',
              columns: [
                {
                  type: 'Column',
                  width: 'stretch',
                  items: [
                    {
                      type: 'TextBlock',
                      text: summary,
                      isSubtle: true,
                      spacing: 'None',
                    },
                  ],
                },
                {
                  type: 'Column',
                  width: 'auto',
                  items: [
                    {
                      type: 'TextBlock',
                      text: `Sjekket: ${new Date().toLocaleString('nb-NO')}`,
                      isSubtle: true,
                      size: 'Small',
                    },
                  ],
                },
              ],
            },
            {
              type: 'Table',
              gridStyle: 'accent',
              showGridLines: true,
              columns: [
                { width: 1 },
                { width: 2 },
                { width: 2 },
                { width: 1 },
                { width: 2 },
                { width: 1 },
                { width: 2 },
              ],
              rows: [
                {
                  type: 'TableRow',
                  style: 'accent',
                  cells: [
                    { type: 'TableCell', items: [{ type: 'TextBlock', text: 'Status', weight: 'Bolder', size: 'Small' }] },
                    { type: 'TableCell', items: [{ type: 'TextBlock', text: 'App', weight: 'Bolder', size: 'Small' }] },
                    { type: 'TableCell', items: [{ type: 'TextBlock', text: 'Credential', weight: 'Bolder', size: 'Small' }] },
                    { type: 'TableCell', items: [{ type: 'TextBlock', text: 'Type', weight: 'Bolder', size: 'Small' }] },
                    { type: 'TableCell', items: [{ type: 'TextBlock', text: 'Tid igjen', weight: 'Bolder', size: 'Small' }] },
                    { type: 'TableCell', items: [{ type: 'TextBlock', text: 'Utløper', weight: 'Bolder', size: 'Small' }] },
                    { type: 'TableCell', items: [{ type: 'TextBlock', text: 'Eier', weight: 'Bolder', size: 'Small' }] },
                  ],
                },
                ...tableRows,
              ],
            },
            {
              type: 'ActionSet',
              actions: [
                {
                  type: 'Action.OpenUrl',
                  title: '🔗 Åpne Azure Portal – App Registrations',
                  url: 'https://portal.azure.com/#view/Microsoft_AAD_IAM/ActiveDirectoryMenuBlade/~/RegisteredApps',
                },
              ],
            },
          ],
        },
      },
    ],
  };
}

export async function sendTeamsNotification(
  alerts: ExpiryAlert[],
  config: Config
): Promise<void> {
  if (alerts.length === 0) {
    console.log('No alerts to send.');
    return;
  }

  const card = buildAdaptiveCard(alerts);

  await axios.post(config.teams.webhookUrl, card, {
    headers: { 'Content-Type': 'application/json' },
  });

  console.log(`Teams notification sent with ${alerts.length} alert(s).`);
}
