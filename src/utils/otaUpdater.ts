import { CapacitorUpdater } from '@capgo/capacitor-updater';
import { APP_VERSION, getOtaManifestUrl, isNativeApp, isSafeHttpsUrl } from './apiConfig';

export interface OtaUpdateInfo {
  version: string;
  bundleUrl?: string;
  checksum?: string;
  apkUrl?: string;
  notes?: string;
}

function normalizeSha256(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const cleaned = raw.trim().replace(/^sha256:/i, '');
  return /^[a-f0-9]{64}$/i.test(cleaned) ? cleaned.toLowerCase() : undefined;
}

export function compareSemver(a: string, b: string): number {
  const pa = a.replace(/^v/i, '').split('.').map(n => parseInt(n, 10) || 0);
  const pb = b.replace(/^v/i, '').split('.').map(n => parseInt(n, 10) || 0);
  const len = Math.max(pa.length, pb.length, 3);
  for (let i = 0; i < len; i++) {
    const va = pa[i] ?? 0;
    const vb = pb[i] ?? 0;
    if (va > vb) return 1;
    if (va < vb) return -1;
  }
  return 0;
}

export async function notifyNativeAppReady(): Promise<void> {
  if (!isNativeApp()) return;
  try {
    await CapacitorUpdater.notifyAppReady();
  } catch {
    // Ignore when running outside native Capacitor shell
  }
}

export async function getCurrentInstalledVersion(): Promise<string> {
  if (!isNativeApp()) return APP_VERSION;
  try {
    const cur = await CapacitorUpdater.current();
    const bundleVer = cur?.bundle?.version;
    if (bundleVer && bundleVer !== 'builtin' && /^\d+\.\d+/.test(bundleVer)) {
      return compareSemver(bundleVer, APP_VERSION) > 0 ? bundleVer : APP_VERSION;
    }
  } catch {
    // Fall back to static APP_VERSION
  }
  return APP_VERSION;
}

export async function checkForOtaUpdate(): Promise<OtaUpdateInfo | null> {
  if (!isNativeApp()) return null;
  const manifestUrl = getOtaManifestUrl();
  if (!manifestUrl || (!manifestUrl.startsWith('https://') && !manifestUrl.startsWith('http://'))) {
    return null;
  }

  try {
    const res = await fetch(manifestUrl, { cache: 'no-store' });
    if (!res.ok) return null;
    const data = (await res.json()) as Record<string, unknown>;
    const remoteVersion = typeof data.version === 'string' ? data.version.trim() : '';
    if (!remoteVersion) return null;

    const currentVersion = await getCurrentInstalledVersion();
    if (compareSemver(remoteVersion, currentVersion) <= 0) {
      return null;
    }

    const bundleUrl =
      typeof data.bundleUrl === 'string' && isSafeHttpsUrl(data.bundleUrl)
        ? data.bundleUrl.trim()
        : undefined;
    const checksum = normalizeSha256(data.checksum);
    const apkUrl =
      typeof data.apkUrl === 'string' && isSafeHttpsUrl(data.apkUrl)
        ? data.apkUrl.trim()
        : undefined;
    const notes = typeof data.notes === 'string' ? data.notes.trim().slice(0, 200) : undefined;

    if (!bundleUrl && !apkUrl) return null;
    return { version: remoteVersion, bundleUrl, checksum, apkUrl, notes };
  } catch {
    return null;
  }
}

export async function applyOtaBundle(
  info: OtaUpdateInfo,
  onStatus?: (message: string) => void
): Promise<boolean> {
  if (!isNativeApp() || !info.bundleUrl || !isSafeHttpsUrl(info.bundleUrl)) {
    return false;
  }

  if (!info.checksum) {
    throw new Error('Thiếu mã xác thực SHA-256 (OTA_CHECKSUM) trên máy chủ cho gói cập nhật này.');
  }

  onStatus?.(`Đang tải gói cập nhật v${info.version}...`);
  const bundle = await CapacitorUpdater.download({
    url: info.bundleUrl,
    version: info.version,
    checksum: info.checksum,
  });

  onStatus?.(`Đang áp dụng phiên bản v${info.version}...`);
  await CapacitorUpdater.set(bundle);
  return true;
}
