/**
 * Dünya Boss'u — shared weekly progress in Firestore.
 *   worldboss/{week}            { layers, damage }            ← whole kingdom (increments)
 *   worldboss/{week}/hits/{uid} { name, damage, layers }      ← each player's weekly total
 * Everything is best-effort: offline or signed-out players simply see their own numbers.
 */
import { getFirestoreCtx } from './cloud';

export interface WbBoard {
  totalLayers: number;
  totalDamage: number;
  top: Array<{ name: string; damage: number; me: boolean }>;
}

export async function submitWorldBossHit(week: string, damage: number, layers: number, name: string): Promise<boolean> {
  try {
    const c = await getFirestoreCtx();
    if (!c || damage <= 0) return false;
    const { fs, db, uid } = c;
    await fs.setDoc(fs.doc(db, 'worldboss', week), { layers: fs.increment(layers), damage: fs.increment(damage) }, { merge: true });
    await fs.setDoc(
      fs.doc(db, 'worldboss', week, 'hits', uid),
      { name: (name || c.name || 'Kahraman').slice(0, 18), damage: fs.increment(damage), layers: fs.increment(layers), updatedAt: fs.serverTimestamp() },
      { merge: true },
    );
    return true;
  } catch {
    return false;
  }
}

export async function fetchWorldBossBoard(week: string): Promise<WbBoard | null> {
  try {
    const c = await getFirestoreCtx();
    if (!c) return null;
    const { fs, db, uid } = c;
    const g = await fs.getDoc(fs.doc(db, 'worldboss', week));
    const gd = g.exists() ? g.data() : {};
    const q = fs.query(fs.collection(db, 'worldboss', week, 'hits'), fs.orderBy('damage', 'desc'), fs.limit(10));
    const snap = await fs.getDocs(q);
    const top: WbBoard['top'] = [];
    snap.forEach((d: { id: string; data: () => { name?: string; damage?: number } }) => {
      const v = d.data();
      top.push({ name: String(v.name ?? '?'), damage: Number(v.damage) || 0, me: d.id === uid });
    });
    return { totalLayers: Number(gd.layers) || 0, totalDamage: Number(gd.damage) || 0, top };
  } catch {
    return null;
  }
}
