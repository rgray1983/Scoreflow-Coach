export const WORKSPACE_STORAGE_KEY = 'scoreflow-coach-workspace-v1';

export const LOCAL_DATA_KEYS = [
  WORKSPACE_STORAGE_KEY,
  'scoreflow-live-match-v4',
  'scoreflow-live-match-v3',
  'scoreflow-coach-practice-plans-v1',
  'scoreflow-rotation-plans-v1'
] as const;

export type CoachBackupPayload = {
  version: 1;
  exportedAt: string;
  app: 'scoreflow-coach';
  data: Record<string, string | null>;
};

export function collectLocalBackup(): CoachBackupPayload {
  const data: Record<string, string | null> = {};
  for (const key of LOCAL_DATA_KEYS) {
    data[key] = localStorage.getItem(key);
  }
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    app: 'scoreflow-coach',
    data
  };
}

export function downloadBackup(payload: CoachBackupPayload = collectLocalBackup()): void {
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  const stamp = payload.exportedAt.slice(0, 10);
  anchor.href = url;
  anchor.download = `scoreflow-coach-backup-${stamp}.json`;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function restoreLocalBackup(payload: CoachBackupPayload): { restored: number } {
  if (payload.app !== 'scoreflow-coach' || payload.version !== 1 || !payload.data) {
    throw new Error('Unrecognized ScoreFlow Coach backup file.');
  }
  let restored = 0;
  for (const key of LOCAL_DATA_KEYS) {
    const value = payload.data[key];
    if (typeof value === 'string') {
      localStorage.setItem(key, value);
      restored += 1;
    } else if (value === null && key in payload.data) {
      localStorage.removeItem(key);
    }
  }
  return { restored };
}

export async function readBackupFile(file: File): Promise<CoachBackupPayload> {
  const text = await file.text();
  const parsed = JSON.parse(text) as CoachBackupPayload;
  if (parsed.app !== 'scoreflow-coach' || parsed.version !== 1) {
    throw new Error('Unrecognized ScoreFlow Coach backup file.');
  }
  return parsed;
}

export function estimateLocalStorageBytes(): number {
  let total = 0;
  for (let index = 0; index < localStorage.length; index += 1) {
    const key = localStorage.key(index);
    if (!key) continue;
    const value = localStorage.getItem(key) ?? '';
    total += key.length + value.length;
  }
  return total * 2;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
