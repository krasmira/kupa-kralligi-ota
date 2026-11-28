/**
 * Clan (guild / lonca) system — Firestore backed.
 *
 *  guilds/{gid}                 { name, nameLower, tag, emblem, ownerUid, ownerName, memberCount, points, createdAt }
 *  guilds/{gid}/members/{uid}   { name, heroId, level, atk, hp, armorPct, power, points, wins, losses, joinedAt, updatedAt }
 *
 * Every player only writes their own member doc; the guild doc only gets
 * memberCount / points increments from members (see firestore.rules).
 */
import { getFirestoreCtx } from './cloud';

export const GUILD_MAX_MEMBERS = 30;
export const DUELS_PER_DAY = 5;

export interface GuildInfo {
  id: string;
  name: string;
  tag: string;
  emblem: number;
  ownerUid: string;
  ownerName: string;
  memberCount: number;
  points: number;
}

export interface GuildMember {
  uid: string;
  name: string;
  heroId: string;
  level: number;
  atk: number;
  hp: number;
  armorPct: number;
  power: number;
  points: number;
  wins: number;
  losses: number;
}

export type MemberProfile = Omit<GuildMember, 'uid' | 'wins' | 'losses' | 'points'> & {
  points: number;
  wins: number;
  losses: number;
};

async function ctx() {
  const c = await getFirestoreCtx();
  if (!c) throw new Error('not-signed-in');
  return c;
}

export async function getMyUid(): Promise<string | null> {
  try {
    const c = await getFirestoreCtx();
    return c?.uid ?? null;
  } catch {
    return null;
  }
}

function toGuild(id: string, d: Record<string, unknown>): GuildInfo {
  return {
    id,
    name: String(d.name ?? 'Klan'),
    tag: String(d.tag ?? ''),
    emblem: Number(d.emblem ?? 0) || 0,
    ownerUid: String(d.ownerUid ?? ''),
    ownerName: String(d.ownerName ?? ''),
    memberCount: Number(d.memberCount ?? 0) || 0,
    points: Number(d.points ?? 0) || 0,
  };
}

export function cleanGuildName(raw: string): string {
  return raw.replace(/\s+/g, ' ').trim().slice(0, 18);
}

export function cleanGuildTag(raw: string): string {
  return raw.replace(/[^0-9A-Za-zÇĞİÖŞÜçğıöşü]/g, '').toLocaleUpperCase('tr-TR').slice(0, 4);
}

export async function createGuild(name: string, tag: string, emblem: number, me: MemberProfile): Promise<GuildInfo> {
  const { fs, db, uid } = await ctx();
  const ref = fs.doc(fs.collection(db, 'guilds'));
  const nm = cleanGuildName(name);
  if (nm.length < 3) throw new Error('name-short');
  const data = {
    name: nm,
    nameLower: nm.toLocaleLowerCase('tr-TR'),
    tag: cleanGuildTag(tag) || nm.slice(0, 3).toLocaleUpperCase('tr-TR'),
    emblem,
    ownerUid: uid,
    ownerName: me.name,
    memberCount: 1,
    points: me.points,
    createdAt: fs.serverTimestamp(),
  };
  await fs.setDoc(ref, data);
  await fs.setDoc(fs.doc(db, 'guilds', ref.id, 'members', uid), {
    ...me,
    joinedAt: fs.serverTimestamp(),
    updatedAt: fs.serverTimestamp(),
  });
  return toGuild(ref.id, data);
}

/** Top clans by points, optionally filtered by a name prefix. */
export async function searchGuilds(query: string): Promise<GuildInfo[]> {
  const { fs, db } = await ctx();
  const q = query.trim().toLocaleLowerCase('tr-TR');
  let snap;
  if (q) {
    snap = await fs.getDocs(
      fs.query(fs.collection(db, 'guilds'), fs.where('nameLower', '>=', q), fs.where('nameLower', '<=', q + ''), fs.limit(20)),
    );
  } else {
    snap = await fs.getDocs(fs.query(fs.collection(db, 'guilds'), fs.orderBy('points', 'desc'), fs.limit(20)));
  }
  const out: GuildInfo[] = [];
  snap.forEach((d: { id: string; data: () => Record<string, unknown> }) => out.push(toGuild(d.id, d.data())));
  return out;
}

export async function getGuild(gid: string): Promise<GuildInfo | null> {
  const { fs, db } = await ctx();
  const s = await fs.getDoc(fs.doc(db, 'guilds', gid));
  return s.exists() ? toGuild(s.id, s.data()) : null;
}

export async function joinGuild(gid: string, me: MemberProfile): Promise<GuildInfo> {
  const { fs, db, uid } = await ctx();
  const g = await getGuild(gid);
  if (!g) throw new Error('not-found');
  if (g.memberCount >= GUILD_MAX_MEMBERS) throw new Error('full');
  await fs.setDoc(fs.doc(db, 'guilds', gid, 'members', uid), {
    ...me,
    joinedAt: fs.serverTimestamp(),
    updatedAt: fs.serverTimestamp(),
  });
  await fs.updateDoc(fs.doc(db, 'guilds', gid), {
    memberCount: fs.increment(1),
    points: fs.increment(me.points),
  });
  return { ...g, memberCount: g.memberCount + 1 };
}

export async function leaveGuild(gid: string, myPoints: number): Promise<void> {
  const { fs, db, uid } = await ctx();
  await fs.deleteDoc(fs.doc(db, 'guilds', gid, 'members', uid));
  await fs
    .updateDoc(fs.doc(db, 'guilds', gid), { memberCount: fs.increment(-1), points: fs.increment(-myPoints) })
    .catch(() => undefined);
}

export async function listMembers(gid: string): Promise<GuildMember[]> {
  const { fs, db } = await ctx();
  const snap = await fs.getDocs(fs.query(fs.collection(db, 'guilds', gid, 'members'), fs.limit(GUILD_MAX_MEMBERS)));
  const out: GuildMember[] = [];
  snap.forEach((d: { id: string; data: () => Record<string, unknown> }) => {
    const x = d.data();
    out.push({
      uid: d.id,
      name: String(x.name ?? 'Oyuncu'),
      heroId: String(x.heroId ?? 'knight'),
      level: Number(x.level ?? 1) || 1,
      atk: Number(x.atk ?? 10) || 10,
      hp: Number(x.hp ?? 100) || 100,
      armorPct: Number(x.armorPct ?? 0) || 0,
      power: Number(x.power ?? 0) || 0,
      points: Number(x.points ?? 0) || 0,
      wins: Number(x.wins ?? 0) || 0,
      losses: Number(x.losses ?? 0) || 0,
    });
  });
  out.sort((a, b) => b.points - a.points || b.power - a.power);
  return out;
}

/** Refresh my member card (hero, stats, duel points). `pointsDelta` also moves the clan total. */
export async function updateMyMember(gid: string, me: MemberProfile, pointsDelta = 0): Promise<void> {
  const { fs, db, uid } = await ctx();
  await fs.setDoc(fs.doc(db, 'guilds', gid, 'members', uid), { ...me, updatedAt: fs.serverTimestamp() }, { merge: true });
  if (pointsDelta) {
    await fs.updateDoc(fs.doc(db, 'guilds', gid), { points: fs.increment(pointsDelta) }).catch(() => undefined);
  }
}
