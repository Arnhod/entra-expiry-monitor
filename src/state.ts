import * as fs from 'fs';
import * as path from 'path';

const STATE_FILE = path.join(process.cwd(), 'notification-state.json');

// Only IDs and timestamps are stored, so the state reveals nothing
// sensitive about the tenant (e.g. app or credential names).
export interface NotificationRecord {
  notifiedAt: string;
  threshold: number;
}

export interface NotificationState {
  [key: string]: NotificationRecord;
}

export function getStateKey(appId: string, keyId: string, threshold: number): string {
  return `${appId}::${keyId}::${threshold}`;
}

export function loadState(): NotificationState {
  if (!fs.existsSync(STATE_FILE)) return {};
  try {
    const content = fs.readFileSync(STATE_FILE, 'utf-8');
    return JSON.parse(content) as NotificationState;
  } catch {
    return {};
  }
}

export function saveState(state: NotificationState): void {
  fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2) + '\n');
}

// Remove state entries for credentials that are no longer expiring
// (e.g. renewed secrets), to keep the file clean
export function pruneState(
  state: NotificationState,
  activeKeys: Set<string>
): NotificationState {
  const pruned: NotificationState = {};
  for (const [key, value] of Object.entries(state)) {
    if (activeKeys.has(key)) {
      pruned[key] = value;
    }
  }
  return pruned;
}
