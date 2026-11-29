import { CLOUD_SAVE_COLLECTION } from './storage';
/**
 * Kupa Krallığı — accounts & cloud save (Firebase Auth + Firestore).
 *
 *  - Google & Apple sign-in. On Android/iOS the native plugin
 *    `@capacitor-firebase/authentication` does the sign-in (Google blocks web
 *    sign-in inside app WebViews); on the web a popup is used.
 *  - The whole save is stored in Firestore at players/{uid}. Delete & reinstall
 *    the game, sign in again → progress comes back.
 *  - Firebase JS SDK is loaded from Google's CDN on demand, so nothing changes
 *    for players who never sign in, and the game stays fully playable offline.
 */
import { Capacitor, registerPlugin } from '@capacitor/core';
import { FIREBASE_CONFIG } from './firebaseConfig';
import type { SaveData } from './types';

const FB_VER = '11.0.2';
const CDN = `https://www.gstatic.com/firebasejs/${FB_VER}`;
const SIGNED_FLAG = 'kk_cloud_signed_in';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

interface NativeAuthPlugin {
  signInWithGoogle(opts?: Any): Promise<Any>;
  signInWithApple(opts?: Any): Promise<Any>;
  signOut(): Promise<void>;
}
const NativeAuth = registerPlugin<NativeAuthPlugin>('FirebaseAuthentication');

let appMod: Any = null;
let authMod: Any = null;
let fsMod: Any = null;
let auth: Any = null;
let db: Any = null;

export interface CloudUser {
  uid: string;
  name: string;
  email: string;
  provider: 'google' | 'apple' | 'other';
}

export function isCloudConfigured(): boolean {
  return Boolean(FIREBASE_CONFIG.apiKey && FIREBASE_CONFIG.projectId);
}

async function ensureInit(): Promise<void> {
  if (auth) return;
  if (!isCloudConfigured()) throw new Error('not-configured');
  appMod = await import(/* @vite-ignore */ `${CDN}/firebase-app.js`);
  authMod = await import(/* @vite-ignore */ `${CDN}/firebase-auth.js`);
  fsMod = await import(/* @vite-ignore */ `${CDN}/firebase-firestore.js`);
  // On Firebase Hosting, sign in through the same domain (Safari/iOS blocks cross-site auth storage)
  const host = typeof location !== 'undefined' ? location.hostname : '';
  const cfg = host.endsWith('.web.app') || host.endsWith('.firebaseapp.com') ? { ...FIREBASE_CONFIG, authDomain: host } : FIREBASE_CONFIG;
  const app = appMod.initializeApp(cfg);
  auth = authMod.getAuth(app);
  await authMod.setPersistence(auth, authMod.browserLocalPersistence).catch(() => undefined);
  db = fsMod.getFirestore(app);
}

function toCloudUser(u: Any): CloudUser {
  const pid = String(u?.providerData?.[0]?.providerId ?? '');
  return {
    uid: u.uid,
    name: u.displayName ?? '',
    email: u.email ?? '',
    provider: pid.includes('google') ? 'google' : pid.includes('apple') ? 'apple' : 'other',
  };
}

export function getCloudUser(): CloudUser | null {
  return auth?.currentUser ? toCloudUser(auth.currentUser) : null;
}

/** Restore a previous session on app start (no UI). */
export async function restoreSession(): Promise<CloudUser | null> {
  if (!isCloudConfigured() || localStorage.getItem(SIGNED_FLAG) !== '1') return null;
  try {
    await ensureInit();
    await authMod.getRedirectResult(auth).catch(() => null);
    if (auth.currentUser) return toCloudUser(auth.currentUser);
    const user = await new Promise<Any>((resolve) => {
      const off = authMod.onAuthStateChanged(auth, (u: Any) => {
        off();
        resolve(u);
      });
      setTimeout(() => resolve(null), 6000);
    });
    return user ? toCloudUser(user) : null;
  } catch {
    return null;
  }
}

export async function signIn(provider: 'google' | 'apple'): Promise<CloudUser> {
  await ensureInit();
  let cred: Any;
  if (Capacitor.isNativePlatform()) {
    if (provider === 'google') {
      const r = await NativeAuth.signInWithGoogle({ skipNativeAuth: true });
      cred = authMod.GoogleAuthProvider.credential(r?.credential?.idToken ?? null, r?.credential?.accessToken ?? null);
    } else {
      const r = await NativeAuth.signInWithApple({ skipNativeAuth: true });
      cred = new authMod.OAuthProvider('apple.com').credential({ idToken: r?.credential?.idToken, rawNonce: r?.credential?.nonce });
    }
    const res = await authMod.signInWithCredential(auth, cred);
    localStorage.setItem(SIGNED_FLAG, '1');
    return toCloudUser(res.user);
  }
  const p = provider === 'google' ? new authMod.GoogleAuthProvider() : new authMod.OAuthProvider('apple.com');
  if (provider === 'apple') {
    p.addScope('email');
    p.addScope('name');
  }
  // Home-screen web app on iPhone/iPad: popups are unreliable -> full-page redirect instead
  const standalone =
    (navigator as unknown as { standalone?: boolean }).standalone === true || window.matchMedia?.('(display-mode: standalone)').matches;
  if (standalone) {
    localStorage.setItem(SIGNED_FLAG, '1');
    await authMod.signInWithRedirect(auth, p);
    return new Promise<CloudUser>(() => undefined); // page navigates away
  }
  const res = await authMod.signInWithPopup(auth, p);
  localStorage.setItem(SIGNED_FLAG, '1');
  return toCloudUser(res.user);
}

export async function signOutCloud(): Promise<void> {
  localStorage.removeItem(SIGNED_FLAG);
  try {
    if (Capacitor.isNativePlatform()) await NativeAuth.signOut().catch(() => undefined);
    if (auth) await authMod.signOut(auth);
  } catch {
    /* ignore */
  }
}

export interface CloudSave {
  save: SaveData;
  savedAt: number;
}

export async function pullCloudSave(): Promise<CloudSave | null> {
  await ensureInit();
  const u = auth.currentUser;
  if (!u) return null;
  const snap = await fsMod.getDoc(fsMod.doc(db, CLOUD_SAVE_COLLECTION, u.uid));
  if (!snap.exists()) return null;
  const d = snap.data();
  try {
    return { save: JSON.parse(d.save) as SaveData, savedAt: Number(d.savedAt) || 0 };
  } catch {
    return null;
  }
}

export async function pushCloudSave(save: SaveData): Promise<void> {
  await ensureInit();
  const u = auth.currentUser;
  if (!u) return;
  await fsMod.setDoc(fsMod.doc(db, CLOUD_SAVE_COLLECTION, u.uid), {
    save: JSON.stringify(save),
    savedAt: save.lastSavedAt ?? Date.now(),
    playerName: save.playerName ?? '',
    bestChapter: save.bestChapter ?? 1,
    updatedAt: fsMod.serverTimestamp(),
  });
}

/** True when this device has (almost) no progress, e.g. right after a reinstall. */
export function isFreshSave(save: SaveData): boolean {
  return (save.bestChapter ?? 1) <= 1 && (save.runsPlayed ?? 0) <= 1;
}

/** Low-level Firestore access for features that live next to the save (clans, duels). */
export async function getFirestoreCtx(): Promise<{ fs: Any; db: Any; uid: string; name: string } | null> {
  if (!isCloudConfigured()) return null;
  await ensureInit();
  const u = auth.currentUser;
  if (!u) return null;
  return { fs: fsMod, db, uid: u.uid, name: u.displayName ?? '' };
}
