import { Capacitor, CapacitorHttp } from '@capacitor/core';
import { CapacitorUpdater } from '@capgo/capacitor-updater';

declare const __APP_VERSION__: string;

// GitHub repo hosting OTA release bundles (public repo with bundle.zip release assets)
export const OTA_GITHUB_REPO = 'krasmira/kupa-kralligi-ota';

interface GitHubRelease {
  tag_name?: string;
  body?: string;
  assets?: Array<{
    name: string;
    digest?: string;
    browser_download_url: string;
  }>;
}

export type OtaCheckResult = 'updated' | 'up-to-date' | 'offline' | 'web';

function normalizeVersion(raw: string): string {
  return raw.trim().replace(/^v/i, '');
}

function compareSemver(a: string, b: string): number {
  const pa = normalizeVersion(a).split('.').map((n) => parseInt(n, 10) || 0);
  const pb = normalizeVersion(b).split('.').map((n) => parseInt(n, 10) || 0);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i++) {
    const da = pa[i] ?? 0;
    const db = pb[i] ?? 0;
    if (da !== db) return da > db ? 1 : -1;
  }
  return 0;
}

let toastTimer: number | null = null;

function showOtaToast(text: string, autoHideMs?: number): HTMLDivElement {
  if (toastTimer !== null) {
    window.clearTimeout(toastTimer);
    toastTimer = null;
  }
  let el = document.getElementById('ota-update-toast') as HTMLDivElement | null;
  if (!el) {
    el = document.createElement('div');
    el.id = 'ota-update-toast';
    Object.assign(el.style, {
      position: 'fixed',
      top: 'max(14px, env(safe-area-inset-top))',
      left: '50%',
      transform: 'translateX(-50%)',
      zIndex: '999999',
      background: 'rgba(18, 22, 34, 0.96)',
      color: '#f8fafc',
      border: '1.5px solid rgba(250, 204, 21, 0.7)',
      borderRadius: '999px',
      padding: '8px 16px',
      fontSize: '13px',
      fontWeight: '700',
      fontFamily: 'system-ui, -apple-system, sans-serif',
      boxShadow: '0 8px 24px rgba(0, 0, 0, 0.5)',
      pointerEvents: 'none',
      whiteSpace: 'nowrap',
    });
    document.body.appendChild(el);
  }
  el.textContent = text;
  if (autoHideMs) {
    toastTimer = window.setTimeout(() => removeOtaToast(), autoHideMs);
  }
  return el;
}

function removeOtaToast(): void {
  if (toastTimer !== null) {
    window.clearTimeout(toastTimer);
    toastTimer = null;
  }
  document.getElementById('ota-update-toast')?.remove();
}

export async function getActiveAppVersion(): Promise<string> {
  if (!Capacitor.isNativePlatform()) return __APP_VERSION__;
  try {
    const current = await CapacitorUpdater.current();
    const v =
      current.bundle.id === 'builtin' || !current.bundle.version || current.bundle.version === 'builtin'
        ? __APP_VERSION__
        : current.bundle.version;
    return normalizeVersion(v);
  } catch {
    return __APP_VERSION__;
  }
}

async function fetchLatestRelease(): Promise<GitHubRelease | null> {
  const apiUrl = `https://api.github.com/repos/${OTA_GITHUB_REPO}/releases/latest`;
  // Use native CapacitorHttp on Android/iOS to bypass WebView CORS completely
  if (Capacitor.isNativePlatform()) {
    const res = await CapacitorHttp.get({
      url: apiUrl,
      headers: {
        Accept: 'application/vnd.github+json',
        'User-Agent': 'KupaKralligiApp',
      },
    });
    if (res.status < 200 || res.status >= 300) return null;
    if (typeof res.data === 'string') {
      return JSON.parse(res.data) as GitHubRelease;
    }
    return res.data as GitHubRelease;
  }
  const res = await fetch(apiUrl);
  if (!res.ok) return null;
  return (await res.json()) as GitHubRelease;
}

let checking = false;

export async function checkForOtaUpdate(interactive = false): Promise<OtaCheckResult> {
  if (!Capacitor.isNativePlatform()) {
    if (interactive) showOtaToast(`Web sürümü: v${__APP_VERSION__}`, 2200);
    return 'web';
  }
  if (!OTA_GITHUB_REPO || OTA_GITHUB_REPO.includes('__OTA_GITHUB_REPO__')) return 'offline';
  if (checking) return 'up-to-date';
  checking = true;

  let progressHandle: { remove: () => Promise<void> } | null = null;
  try {
    const activeVersion = await getActiveAppVersion();
    const release = await fetchLatestRelease();
    if (!release) {
      if (interactive) showOtaToast('Güncelleme sunucusuna ulaşılamadı', 2500);
      return 'offline';
    }

    const tag = release.tag_name;
    const zipAsset = release.assets?.find((a) => a.name.endsWith('.zip'));
    if (!tag || !zipAsset?.browser_download_url) {
      if (interactive) showOtaToast(`Oyun güncel (v${activeVersion})`, 2200);
      return 'up-to-date';
    }

    const remoteVersion = normalizeVersion(tag);
    if (compareSemver(remoteVersion, activeVersion) <= 0) {
      if (interactive) showOtaToast(`Oyun güncel (v${activeVersion})`, 2200);
      return 'up-to-date';
    }

    const checksumFromDigest = zipAsset.digest?.replace(/^sha256:/i, '').trim() ?? '';
    const checksumFromBody = release.body?.match(/SHA256:([0-9a-fA-F]{64})/)?.[1]?.toLowerCase() ?? '';
    const checksum = checksumFromDigest || checksumFromBody;
    if (!checksum) {
      if (interactive) showOtaToast('Güncelleme doğrulama kodu eksik', 2800);
      return 'offline';
    }

    showOtaToast(`Yeni sürüm indiriliyor (v${remoteVersion})... %0`);
    progressHandle = await CapacitorUpdater.addListener('download', (info) => {
      const pct = Math.max(0, Math.min(100, Math.round(info.percent ?? 0)));
      showOtaToast(`Yeni sürüm indiriliyor (v${remoteVersion})... %${pct}`);
    });

    const bundle = await CapacitorUpdater.download({
      url: zipAsset.browser_download_url,
      version: remoteVersion,
      checksum,
    });

    showOtaToast(`v${remoteVersion} uygulanıyor...`);
    await CapacitorUpdater.set({ id: bundle.id });
    return 'updated';
  } catch (err) {
    console.warn('[OTA] Update check skipped/failed:', err);
    if (interactive) {
      const msg = err instanceof Error ? err.message : String(err);
      showOtaToast(`Güncelleme hatası: ${msg.slice(0, 40)}`, 3500);
    } else {
      removeOtaToast();
    }
    return 'offline';
  } finally {
    if (progressHandle) {
      void progressHandle.remove().catch(() => {});
    }
    checking = false;
  }
}

export function initOtaUpdater(): void {
  if (!Capacitor.isNativePlatform()) return;

  // Must be called on every launch so CapacitorUpdater knows the bundle booted cleanly
  CapacitorUpdater.notifyAppReady().catch((err) => {
    console.warn('[OTA] notifyAppReady error:', err);
  });

  // Check shortly after startup
  setTimeout(() => {
    void checkForOtaUpdate(false);
  }, 1500);

  // Also check when returning to the app from background
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      void checkForOtaUpdate(false);
    }
  });
}
