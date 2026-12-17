import { Capacitor } from '@capacitor/core';

export const APP_VERSION = '1.0.3';

function sanitizeHttpBase(raw: string | undefined): string {
  if (!raw) return '';
  const trimmed = raw.trim().replace(/\/+$/, '');
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return `${parsed.origin}${parsed.pathname}`.replace(/\/+$/, '');
    }
  } catch {
    return '';
  }
  return '';
}

export function getApiBaseUrl(): string {
  return sanitizeHttpBase(import.meta.env.VITE_API_BASE_URL as string | undefined);
}

export function getApiUrl(path: string): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  if (!isNativeApp()) {
    return normalizedPath;
  }
  const base = getApiBaseUrl();
  return base ? `${base}${normalizedPath}` : normalizedPath;
}

export function getOtaManifestUrl(): string {
  const explicit = sanitizeHttpBase(
    import.meta.env.VITE_OTA_MANIFEST_URL as string | undefined
  );
  if (explicit) return explicit;
  return getApiUrl('/api/app-update.json');
}

export function isNativeApp(): boolean {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

export function isSafeHttpsUrl(raw: string | undefined | null): boolean {
  if (!raw || typeof raw !== 'string') return false;
  try {
    const u = new URL(raw.trim());
    return u.protocol === 'https:';
  } catch {
    return false;
  }
}
