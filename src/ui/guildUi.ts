/** Klan (lonca) dialog + turn-based clan duel overlay. */
import type { OriginalCupEngine } from '../game/engine';
import { HEROES } from '../game/data';
import type { HeroId } from '../game/types';
import {
  DUELS_PER_DAY,
  GUILD_MAX_MEMBERS,
  cleanGuildTag,
  createGuild,
  getGuild,
  getMyUid,
  joinGuild,
  leaveGuild,
  listMembers,
  searchGuilds,
  updateMyMember,
  type GuildInfo,
  type GuildMember,
  type MemberProfile,
} from '../game/guild';
import { DUEL_MAX_TURNS, aiTurn, gradeFromCursor, guard, makeDuelist, strike, type DuelLogEntry, type Duelist } from '../game/duel';
import { openTopLayer, closeTopLayer } from './dialogs';
import { iconSvg, type IconName } from './icons';
import { drawDuelScene, DUEL_ME_X, DUEL_OPP_X, type DuelFighterView, type DuelFloat } from '../game/duelScene';
import { GROUND_Y } from '../game/types';

export interface GuildUiDeps {
  engine: OriginalCupEngine;
  drawHero: (cv: HTMLCanvasElement, heroId: HeroId, scale: number, phase?: number) => void;
  drawBackdrop: (ctx: CanvasRenderingContext2D, w: number, h: number, heroId: HeroId, chapter: number) => void;
  isSignedIn: () => boolean;
  signIn: () => Promise<void>;
  isTr: () => boolean;
}

const EMBLEMS: Array<{ icon: IconName; c1: string; c2: string }> = [
  { icon: 'sword', c1: '#fbbf24', c2: '#b45309' },
  { icon: 'shield', c1: '#60a5fa', c2: '#1d4ed8' },
  { icon: 'crown', c1: '#fde047', c2: '#ca8a04' },
  { icon: 'skull', c1: '#a78bfa', c2: '#5b21b6' },
  { icon: 'burn', c1: '#fb923c', c2: '#c2410c' },
  { icon: 'freeze', c1: '#67e8f9', c2: '#0e7490' },
  { icon: 'crit', c1: '#facc15', c2: '#a16207' },
  { icon: 'heart', c1: '#fb7185', c2: '#be123c' },
  { icon: 'headshot', c1: '#f87171', c2: '#991b1b' },
  { icon: 'gem', c1: '#38bdf8', c2: '#0369a1' },
  { icon: 'cup', c1: '#fcd34d', c2: '#b45309' },
  { icon: 'dodge', c1: '#4ade80', c2: '#15803d' },
];
const WIN_POINTS = 25;
const LOSS_POINTS = 10;
const WIN_GOLD = 60;
const LOSS_GOLD = 15;

let D: GuildUiDeps;
let dlg: HTMLDialogElement;
let body: HTMLElement;
let view: 'home' | 'browse' | 'create' = 'home';
let busy = false;
let msg: { text: string; err?: boolean } | null = null;
let cachedGuild: GuildInfo | null = null;
let cachedMembers: GuildMember[] = [];
let myUid: string | null = null;
let pickedEmblem = 0;

const t = (tr: string, en: string) => (D.isTr() ? tr : en);
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const isHero = (id: string): id is HeroId => Object.prototype.hasOwnProperty.call(HEROES, id);
const heroName = (id: string) => {
  const h = isHero(id) ? HEROES[id] : null;
  return h ? (D.isTr() ? h.nameTr : h.nameEn) : id;
};
const today = () => new Date().toISOString().slice(0, 10);
const up = (s: string) => s.toLocaleUpperCase(D.isTr() ? 'tr-TR' : 'en-US');

function myProfile(): MemberProfile {
  const s = D.engine.getSave();
  const st = D.engine.getHeroPreviewStats(s.selectedHero);
  return {
    name: s.playerName || 'KupaAvcısı',
    heroId: s.selectedHero,
    level: s.heroLevels[s.selectedHero] ?? 1,
    atk: Math.round(st.atk),
    hp: Math.round(st.maxHp),
    armorPct: Math.round(st.armorPct * 100) / 100,
    power: D.engine.getPlayerPower(),
    points: s.duelPoints ?? 0,
    wins: s.duelWins ?? 0,
    losses: s.duelLosses ?? 0,
  };
}

function duelsLeft(): number {
  const s = D.engine.getSave();
  if (s.duelDay !== today()) return DUELS_PER_DAY;
  return Math.max(0, DUELS_PER_DAY - (s.duelsToday ?? 0));
}

function errText(e: unknown): string {
  const m = String((e as Error)?.message ?? e);
  if (m.includes('not-signed-in')) return t('Önce Google ile giriş yap.', 'Sign in with Google first.');
  if (m.includes('full')) return t('Bu klan dolu.', 'This clan is full.');
  if (m.includes('name-short')) return t('Klan adı en az 3 harf olmalı.', 'Clan name needs 3+ letters.');
  if (m.includes('permission')) return t('Sunucu izni yok (Firestore kuralları güncellenmeli).', 'No server permission (Firestore rules).');
  if (m.includes('not-found')) return t('Klan bulunamadı.', 'Clan not found.');
  return t('Bağlantı hatası, tekrar dene.', 'Connection error, try again.');
}

async function run(fn: () => Promise<void>): Promise<void> {
  if (busy) return;
  busy = true;
  render();
  try {
    await fn();
  } catch (e) {
    console.warn('[guild]', e);
    msg = { text: errText(e), err: true };
  } finally {
    busy = false;
    render();
  }
}

/** Game-style heraldic shield with a vector icon in the middle. */
export function crestHtml(i: number, cls = 'gd-mini-crest'): string {
  const e = EMBLEMS[((i % EMBLEMS.length) + EMBLEMS.length) % EMBLEMS.length];
  const gid = `gdg${Math.random().toString(36).slice(2, 8)}`;
  return `<div class="${cls}"><svg class="gd-shield" viewBox="0 0 84 92" aria-hidden="true"><defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${e.c1}"/><stop offset="1" stop-color="${e.c2}"/></linearGradient></defs>
    <path d="M42 4 L78 14 V44 C78 66 62 80 42 88 C22 80 6 66 6 44 V14Z" fill="url(#${gid})" stroke="#141218" stroke-width="5" stroke-linejoin="round"/>
    <path d="M42 11 L71 19 V44 C71 62 58 74 42 81" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="3"/>
    <path d="M6 14 L42 4 L78 14" fill="none" stroke="#fde68a" stroke-width="3" stroke-linecap="round"/></svg>${iconSvg(e.icon)}</div>`;
}

function setHeader(name: string, emblem: number, plateLbl: string, plateVal: string, hint: string): void {
  (document.getElementById('gdCrest') as HTMLElement).innerHTML = crestHtml(emblem, 'gd-crest-inner');
  (document.getElementById('gdCrest') as HTMLElement).firstElementChild?.classList.add('gd-crest-fill');
  (document.getElementById('gdName') as HTMLElement).textContent = name;
  (document.getElementById('gdPlateLbl') as HTMLElement).textContent = plateLbl;
  (document.getElementById('gdPlateVal') as HTMLElement).textContent = plateVal;
  (document.getElementById('gdHint') as HTMLElement).innerHTML = hint;
}

function msgHtml(): string {
  if (busy) return `<div class="gd-msg">${t('Yükleniyor…', 'Loading…')}</div>`;
  return msg ? `<div class="gd-msg${msg.err ? ' gd-msg--err' : ''}">${esc(msg.text)}</div>` : '';
}

function trainBtn(): string {
  return `<button type="button" class="gd-train" data-g="practice">⚔ ${t('ANTRENMAN', 'PRACTICE')}<small>${t('Bota karşı düello • puan yok', 'Duel a bot • no points')}</small></button>`;
}

function drawPortraits(): void {
  body.querySelectorAll<HTMLCanvasElement>('canvas[data-hero]').forEach((c) => {
    const id = c.dataset.hero ?? 'knight';
    D.drawHero(c, (isHero(id) ? id : 'knight') as HeroId, 0.95, 0);
  });
}

function render(): void {
  if (!dlg) return;
  const s = D.engine.getSave();
  if (!D.isSignedIn()) {
    setHeader(t('KLANLAR', 'CLANS'), 2, t('Düello Puanın', 'Duel Points'), String(s.duelPoints ?? 0),
      t('Bir <b>klana katıl</b>, klan arkadaşlarınla <b>sıra tabanlı düello</b> yap ve klanını zirveye taşı!', 'Join a <b>clan</b>, fight <b>turn-based duels</b> and lead your clan to the top!'));
    body.innerHTML = `${msgHtml()}
      <button type="button" class="gd-btn gd-btn--blue gd-btn--wide gd-google" data-g="signin" ${busy ? 'disabled' : ''}><i>G</i>${t('Google ile Giriş Yap', 'Sign in with Google')}</button>
      <div class="gd-empty">${t('Klanlar çevrim içi çalışır. Giriş yapınca klan kurabilir ya da bir klana katılabilirsin.', 'Clans are online. Sign in to found or join a clan.')}</div>
      ${trainBtn()}`;
    return;
  }
  if (view === 'create') {
    setHeader(t('KLAN KUR', 'FOUND A CLAN'), pickedEmblem, t('Kuruluş', 'Cost'), t('ÜCRETSİZ', 'FREE'), t('Bir ad, kısa bir etiket ve <b>arma</b> seç.', 'Pick a name, a short tag and a <b>crest</b>.'));
    body.innerHTML = `${msgHtml()}
      <div class="gd-label">${t('KLAN ADI', 'CLAN NAME')}</div>
      <input class="gd-input" id="gName" maxlength="18" placeholder="${t('Örn. Kupa Kurtları', 'e.g. Cup Wolves')}">
      <div class="gd-label">${t('ETİKET (4 HARF)', 'TAG (4 LETTERS)')}</div>
      <input class="gd-input" id="gTag" maxlength="4" placeholder="KUPA">
      <div class="gd-label">${t('ARMA', 'CREST')}</div>
      <div class="gd-emblems">${EMBLEMS.map((_, i) => `<button type="button" data-emb="${i}" class="${i === pickedEmblem ? 'is-on' : ''}">${crestHtml(i)}</button>`).join('')}</div>
      <div class="gd-row-actions">
        <button type="button" class="gd-btn gd-btn--red" data-g="back">${t('GERİ', 'BACK')}</button>
        <button type="button" class="gd-btn" data-g="docreate" ${busy ? 'disabled' : ''}>${t('KLANI KUR', 'FOUND')}</button>
      </div>`;
    return;
  }
  if (!s.guildId || view === 'browse') {
    setHeader(s.guildId ? up(s.guildName ?? 'Klan') : t('KLANLAR', 'CLANS'), s.guildId ? cachedGuild?.emblem ?? 0 : 2, t('Düello Puanın', 'Duel Points'), String(s.duelPoints ?? 0),
      s.guildId ? t('Diğer klanlara göz at.', 'Browse other clans.') : t('Henüz bir klanın yok. <b>Katıl</b> ya da <b>kendi klanını kur</b>!', 'No clan yet. <b>Join</b> one or <b>found your own</b>!'));
    body.innerHTML = `${s.guildId ? tabsHtml('browse') : ''}${msgHtml()}
      <div class="gd-search"><input class="gd-input" id="gSearch" placeholder="${t('Klan ara…', 'Search clans…')}"><button type="button" class="gd-btn gd-btn--blue" data-g="search">${t('ARA', 'FIND')}</button></div>
      ${listHtml()}
      ${s.guildId ? '' : `<button type="button" class="gd-btn gd-btn--wide" data-g="create">＋ ${t('KLAN KUR', 'FOUND A CLAN')}</button>${trainBtn()}`}`;
    return;
  }
  const g = cachedGuild;
  const left = duelsLeft();
  setHeader(up(g?.name ?? s.guildName ?? 'Klan') + (g?.tag || s.guildTag ? ` [${g?.tag ?? s.guildTag}]` : ''), g?.emblem ?? 0, t('Klan Puanı', 'Clan Points'), String(g?.points ?? 0),
    `👥 <b>${g?.memberCount ?? cachedMembers.length}/${GUILD_MAX_MEMBERS}</b> · ${t('Düello hakkı', 'Duels')}: <b>${left}/${DUELS_PER_DAY}</b> · ${t('Sen', 'You')}: <b>${s.duelPoints ?? 0}</b> (${s.duelWins ?? 0}G-${s.duelLosses ?? 0}M)`);
  const rows = cachedMembers
    .map((m, i) => {
      const me = m.uid === myUid;
      return `<div class="gd-row${me ? ' is-me' : ''}">
        <div class="gd-rank r${i + 1}">${i + 1}</div>
        <canvas class="gd-portrait" width="112" height="112" data-hero="${esc(m.heroId)}"></canvas>
        <div style="min-inline-size:0"><div class="gd-name">${esc(m.name)}${me ? ` <small>(${t('sen', 'you')})</small>` : ''}</div>
          <div class="gd-meta"><span>${esc(heroName(m.heroId))} Lv.${m.level}</span><span>⚡${m.power}</span><b>🏆${m.points}</b></div></div>
        ${me ? '' : `<button type="button" class="gd-btn gd-btn--vs" data-duel="${esc(m.uid)}" ${left <= 0 || busy ? 'disabled' : ''}>VS</button>`}
      </div>`;
    })
    .join('');
  body.innerHTML = `${tabsHtml('home')}${msgHtml()}
    ${rows || `<div class="gd-empty">${t('Üyeler yükleniyor…', 'Loading members…')}</div>`}
    ${cachedMembers.length <= 1 && !busy ? `<div class="gd-empty">${t('Klanda henüz başka kimse yok. Arkadaşlarına klan adını söyle, aratıp katılsınlar!', 'Nobody else yet. Tell friends the clan name so they can join!')}</div>` : ''}
    ${trainBtn()}
    <div class="gd-row-actions">
      <button type="button" class="gd-btn gd-btn--blue" data-g="refresh">${t('YENİLE', 'REFRESH')}</button>
      <button type="button" class="gd-btn gd-btn--red" data-g="leave">${t('AYRIL', 'LEAVE')}</button>
    </div>`;
  drawPortraits();
}

function tabsHtml(on: 'home' | 'browse'): string {
  return `<div class="gd-tabs"><button type="button" class="gd-tab${on === 'home' ? ' is-on' : ''}" data-g="home">${t('ÜYELER', 'MEMBERS')}</button><button type="button" class="gd-tab${on === 'browse' ? ' is-on' : ''}" data-g="browse">${t('KLANLAR', 'CLANS')}</button></div>`;
}

let browseList: GuildInfo[] = [];
function listHtml(): string {
  if (!browseList.length) return `<div class="gd-empty">${busy ? '…' : t('Klan bulunamadı. İlk klanı sen kur!', 'No clans found. Be the first!')}</div>`;
  const mine = D.engine.getSave().guildId;
  return browseList
    .map(
      (g, i) => `<div class="gd-row gd-row--guild${g.id === mine ? ' is-me' : ''}">
      <div class="gd-rank r${i + 1}">${i + 1}</div>${crestHtml(g.emblem)}
      <div style="min-inline-size:0"><div class="gd-name">${esc(g.name)} <small>[${esc(g.tag)}]</small></div>
      <div class="gd-meta"><span>👥 ${g.memberCount}/${GUILD_MAX_MEMBERS}</span><b>🏆 ${g.points}</b></div></div>
      ${g.id === mine ? `<span class="gd-meta">✓</span>` : mine ? '<span></span>' : `<button type="button" class="gd-btn" data-join="${esc(g.id)}" ${g.memberCount >= GUILD_MAX_MEMBERS || busy ? 'disabled' : ''}>${t('KATIL', 'JOIN')}</button>`}
    </div>`,
    )
    .join('');
}

async function loadHome(): Promise<void> {
  const s = D.engine.getSave();
  if (!s.guildId) return;
  myUid = await getMyUid();
  const g = await getGuild(s.guildId);
  if (!g) {
    s.guildId = null;
    s.guildName = null;
    s.guildTag = null;
    D.engine.commitSave();
    cachedGuild = null;
    cachedMembers = [];
    return;
  }
  cachedGuild = g;
  s.guildName = g.name;
  s.guildTag = g.tag;
  s.guildEmblem = g.emblem;
  D.engine.commitSave();
  refreshClanBar();
  await updateMyMember(g.id, myProfile()).catch(() => undefined);
  cachedMembers = await listMembers(g.id);
}

async function loadBrowse(q = ''): Promise<void> {
  browseList = await searchGuilds(q);
}

export function openGuild(): void {
  msg = null;
  view = 'home';
  render();
  openTopLayer(dlg);
  if (!D.isSignedIn()) return;
  const s = D.engine.getSave();
  void run(async () => {
    if (s.guildId) await loadHome();
    else await loadBrowse();
  });
}

function onClick(ev: Event): void {
  const el = (ev.target as HTMLElement).closest<HTMLElement>('[data-g],[data-join],[data-duel],[data-emb]');
  if (!el || busy) return;
  const s = D.engine.getSave();
  if (el.dataset.emb) {
    pickedEmblem = Number(el.dataset.emb) || 0;
    const name = (document.getElementById('gName') as HTMLInputElement | null)?.value ?? '';
    const tag = (document.getElementById('gTag') as HTMLInputElement | null)?.value ?? '';
    render();
    (document.getElementById('gName') as HTMLInputElement).value = name;
    (document.getElementById('gTag') as HTMLInputElement).value = tag;
    return;
  }
  if (el.dataset.join) {
    const gid = el.dataset.join;
    void run(async () => {
      const g = await joinGuild(gid, myProfile());
      s.guildEmblem = g.emblem;
      s.guildId = g.id;
      s.guildName = g.name;
      s.guildTag = g.tag;
      D.engine.commitSave();
      view = 'home';
      msg = { text: t(`${g.name} klanına katıldın!`, `You joined ${g.name}!`) };
      await loadHome();
    });
    return;
  }
  if (el.dataset.duel) {
    const opp = cachedMembers.find((m) => m.uid === el.dataset.duel);
    if (opp) startDuel(opp, true);
    return;
  }
  switch (el.dataset.g) {
    case 'signin':
      void run(async () => {
        await D.signIn();
        if (D.isSignedIn()) {
          if (s.guildId) await loadHome();
          else await loadBrowse();
        }
      });
      break;
    case 'practice':
      startPractice();
      break;
    case 'search': {
      const q = (document.getElementById('gSearch') as HTMLInputElement | null)?.value ?? '';
      msg = null;
      void run(() => loadBrowse(q));
      break;
    }
    case 'create':
      msg = null;
      view = 'create';
      render();
      break;
    case 'back':
      msg = null;
      view = s.guildId ? 'home' : 'browse';
      render();
      break;
    case 'home':
      msg = null;
      view = 'home';
      void run(loadHome);
      break;
    case 'browse':
      msg = null;
      view = 'browse';
      void run(() => loadBrowse());
      break;
    case 'refresh':
      msg = null;
      void run(loadHome);
      break;
    case 'docreate': {
      const name = (document.getElementById('gName') as HTMLInputElement).value;
      const tag = cleanGuildTag((document.getElementById('gTag') as HTMLInputElement).value);
      void run(async () => {
        const g = await createGuild(name, tag, pickedEmblem, myProfile());
        s.guildEmblem = g.emblem;
        s.guildId = g.id;
        s.guildName = g.name;
        s.guildTag = g.tag;
        D.engine.commitSave();
        view = 'home';
        msg = { text: t(`${g.name} kuruldu! Arkadaşların klan adını aratıp katılabilir.`, `${g.name} founded!`) };
        await loadHome();
      });
      break;
    }
    case 'leave':
      if (!window.confirm(t('Klandan ayrılmak istediğine emin misin?', 'Leave this clan?'))) return;
      void run(async () => {
        if (s.guildId) await leaveGuild(s.guildId, s.duelPoints ?? 0);
        s.guildId = null;
        s.guildName = null;
        s.guildTag = null;
        D.engine.commitSave();
        refreshClanBar();
        cachedGuild = null;
        cachedMembers = [];
        view = 'browse';
        msg = { text: t('Klandan ayrıldın.', 'You left the clan.') };
        await loadBrowse();
      });
      break;
  }
}

// ───────────────────────── Duel ─────────────────────────
interface DuelState {
  me: Duelist;
  opp: Duelist;
  ranked: boolean;
  turn: 'me' | 'opp' | 'done';
  turns: number;
  barOn: boolean;
  barT0: number;
  raf: number;
  t0: number;
  lastTs: number;
  fx: { me: FxState; opp: FxState };
  floats: DuelFloat[];
}
interface FxState {
  lunge: number;
  lungeDir: number;
  attackAnim: number;
  hitFlash: number;
}
let duel: DuelState | null = null;
let duelDlg: HTMLDialogElement;
const q = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

function startPractice(): void {
  const s = D.engine.getSave();
  const st = D.engine.getHeroPreviewStats(s.selectedHero);
  const pool = (Object.keys(HEROES) as HeroId[]).filter((h) => h !== s.selectedHero);
  const heroId = pool[Math.floor(Math.random() * pool.length)] ?? 'knight';
  const k = 0.85 + Math.random() * 0.25;
  const opp: GuildMember = {
    uid: 'bot',
    name: `${heroName(heroId)} (Bot)`,
    heroId,
    level: s.heroLevels[s.selectedHero] ?? 1,
    atk: st.atk * k,
    hp: st.maxHp * (0.9 + Math.random() * 0.2),
    armorPct: st.armorPct,
    power: 0,
    points: 0,
    wins: 0,
    losses: 0,
  };
  startDuel(opp, false);
}

function newFx(): FxState {
  return { lunge: 0, lungeDir: 0, attackAnim: 0, hitFlash: 0 };
}

function view_(d: Duelist, fx: FxState): DuelFighterView {
  return {
    heroId: d.heroId as HeroId,
    hp: d.hp,
    maxHp: d.maxHp,
    armorPct: d.armorPct,
    energy: d.energy,
    guarding: d.guarding,
    lunge: fx.lunge,
    attackAnim: fx.attackAnim,
    hitFlash: fx.hitFlash,
  };
}

function startDuel(opp: GuildMember, ranked: boolean): void {
  if (ranked && duelsLeft() <= 0) {
    msg = { text: t('Bugünlük düello hakkın bitti. Yarın yine gel!', 'No duels left today.'), err: true };
    render();
    return;
  }
  const p = myProfile();
  const oppHero = isHero(opp.heroId) ? opp.heroId : 'knight';
  duel = {
    me: makeDuelist(p.name, p.heroId, p.hp, p.atk, p.armorPct),
    opp: makeDuelist(opp.name, oppHero, opp.hp, opp.atk, opp.armorPct),
    ranked,
    turn: 'me',
    turns: 0,
    barOn: false,
    barT0: 0,
    raf: 0,
    t0: performance.now(),
    lastTs: performance.now(),
    fx: { me: newFx(), opp: newFx() },
    floats: [],
  };
  q('duelMeName').textContent = p.name;
  q('duelOppName').textContent = opp.name;
  q('duelResult').hidden = true;
  q('duelStrike').hidden = false;
  q('duelDefBtn').textContent = t('SAVUN', 'GUARD');
  openTopLayer(duelDlg);
  setTurn('me');
  const cv = q<HTMLCanvasElement>('duelCv');
  const loop = (ts: number) => {
    if (!duel) return;
    const dt = Math.min(0.05, (ts - duel.lastTs) / 1000);
    duel.lastTs = ts;
    for (const f of [duel.fx.me, duel.fx.opp]) {
      if (f.lungeDir > 0) {
        f.lunge = Math.min(1, f.lunge + dt * 7);
        if (f.lunge >= 1) f.lungeDir = -1;
      } else if (f.lungeDir < 0) {
        f.lunge = Math.max(0, f.lunge - dt * 4);
        if (f.lunge <= 0) f.lungeDir = 0;
      }
      f.attackAnim = Math.max(0, f.attackAnim - dt * 2.6);
      f.hitFlash = Math.max(0, f.hitFlash - dt * 4);
    }
    for (const fl of duel.floats) {
      fl.y += fl.vy * dt;
      fl.life -= dt;
    }
    duel.floats = duel.floats.filter((fl) => fl.life > 0);
    const r = cv.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(200, Math.round(r.width * dpr));
    const h = Math.max(300, Math.round(r.height * dpr));
    if (cv.width !== w || cv.height !== h) {
      cv.width = w;
      cv.height = h;
    }
    const ctx = cv.getContext('2d');
    if (ctx) {
      try {
        drawDuelScene(ctx, w, h, D.engine.getSave().chapter ?? 1, (ts - duel.t0) / 1000, view_(duel.me, duel.fx.me), view_(duel.opp, duel.fx.opp), duel.floats);
      } catch {
        /* assets still loading */
      }
    }
    if (duel.barOn) q('duelCursor').style.left = `${(barPos(ts) * 100).toFixed(2)}%`;
    duel.raf = requestAnimationFrame(loop);
  };
  duel.raf = requestAnimationFrame(loop);
}

function barPos(ts: number): number {
  if (!duel) return 0;
  const p = ((ts - duel.barT0) / 1000) * 0.95;
  const f = p % 2;
  return f < 1 ? f : 2 - f;
}

function syncDuelUi(): void {
  if (!duel) return;
  const myTurn = duel.turn === 'me';
  const en = Math.round(duel.me.energy);
  q('duelSupFill').style.width = `${en}%`;
  q('duelSupLbl').textContent = `⚡ ${en}%`;
  q<HTMLButtonElement>('duelAtkBtn').disabled = !myTurn;
  q('duelAtkBtn').classList.toggle('is-ready', myTurn);
  q<HTMLButtonElement>('duelDefBtn').disabled = !myTurn || duel.barOn;
  q<HTMLButtonElement>('duelSupBtn').disabled = !myTurn || duel.barOn || duel.me.energy < 100;
  q('duelSupBtn').classList.toggle('is-ready', myTurn && duel.me.energy >= 100);
  q('duelTimingWrap').classList.toggle('is-dim', !(myTurn && duel.barOn));
}

function setTurn(who: 'me' | 'opp'): void {
  if (!duel) return;
  duel.turn = who;
  const el = q('duelTurn');
  el.textContent = who === 'me' ? t('SIRA SENDE', 'YOUR TURN') : t('RAKİBİN SIRASI', "OPPONENT'S TURN");
  el.classList.toggle('is-opp', who === 'opp');
  if (who === 'me') {
    duel.me.guarding = false;
    // Like the real battle: the timing bar starts running right away
    duel.barOn = true;
    duel.barT0 = performance.now();
  }
  q('duelAtkLbl').textContent = t('VUR!', 'HIT!');
  syncDuelUi();
  if (who === 'opp') {
    window.setTimeout(() => {
      if (!duel || duel.turn !== 'opp') return;
      animate(aiTurn(duel.opp, duel.me));
    }, 750);
  }
}

function float(side: 'me' | 'opp', text: string, color: string, scale = 1): void {
  if (!duel) return;
  const x = side === 'me' ? DUEL_ME_X : DUEL_OPP_X;
  duel.floats.push({ x: x + (Math.random() - 0.5) * 12, y: GROUND_Y - 70, vy: -36, text, color, scale, life: 0.95, maxLife: 0.95 });
}

function animate(e: DuelLogEntry): void {
  if (!duel) return;
  const atk = e.actor === 'me' ? duel.fx.me : duel.fx.opp;
  const def = e.actor === 'me' ? duel.fx.opp : duel.fx.me;
  const defSide = e.actor === 'me' ? 'opp' : 'me';
  if (e.kind === 'guard') {
    float(e.actor, `🛡 +${e.heal}`, '#86EFAC', 0.95);
  } else {
    atk.lungeDir = 1;
    atk.attackAnim = 1;
    window.setTimeout(() => {
      if (!duel) return;
      def.hitFlash = 1;
      const label = e.grade === 'perfect' ? t('MÜKEMMEL! ', 'PERFECT! ') : e.grade === 'super' ? t('SÜPER! ', 'SUPER! ') : '';
      const color = e.grade === 'perfect' ? '#FDE047' : e.grade === 'super' ? '#FB923C' : e.grade === 'miss' ? '#CBD5E1' : '#FFFFFF';
      float(defSide, `${label}-${e.dmg}${e.blocked ? ' 🛡' : ''}`, color, e.grade === 'super' ? 1.3 : e.grade === 'perfect' ? 1.15 : 0.95);
    }, 140);
  }
  window.setTimeout(() => {
    if (!duel) return;
    syncDuelUi();
    duel.turns++;
    if (duel.me.hp <= 0 || duel.opp.hp <= 0 || duel.turns >= DUEL_MAX_TURNS * 2) {
      window.setTimeout(() => finish(), 350);
      duel.turn = 'done';
      return;
    }
    setTurn(e.actor === 'me' ? 'opp' : 'me');
  }, 720);
  syncDuelUi();
}

function onAttack(): void {
  if (!duel || duel.turn !== 'me') return;
  if (!duel.barOn) {
    duel.barOn = true;
    duel.barT0 = performance.now();
    syncDuelUi();
    return;
  }
  const x = barPos(performance.now());
  duel.barOn = false;
  duel.turn = 'done';
  animate(strike(duel.me, duel.opp, gradeFromCursor(x), 'me'));
}

function onGuard(): void {
  if (!duel || duel.turn !== 'me') return;
  duel.barOn = false;
  duel.turn = 'done';
  animate(guard(duel.me, 'me'));
}

function onSuper(): void {
  if (!duel || duel.turn !== 'me' || duel.me.energy < 100) return;
  duel.barOn = false;
  duel.turn = 'done';
  animate(strike(duel.me, duel.opp, 'super', 'me'));
}

function finish(forfeit = false): void {
  if (!duel) return;
  const d = duel;
  d.turn = 'done';
  d.barOn = false;
  const won = !forfeit && (d.opp.hp <= 0 || (d.me.hp > 0 && d.me.hp / d.me.maxHp >= d.opp.hp / d.opp.maxHp));
  const s = D.engine.getSave();
  let sub = '';
  if (d.ranked) {
    if (s.duelDay !== today()) {
      s.duelDay = today();
      s.duelsToday = 0;
    }
    s.duelsToday = (s.duelsToday ?? 0) + 1;
    const before = s.duelPoints ?? 0;
    const after = won ? before + WIN_POINTS : Math.max(0, before - LOSS_POINTS);
    s.duelPoints = after;
    if (won) s.duelWins = (s.duelWins ?? 0) + 1;
    else s.duelLosses = (s.duelLosses ?? 0) + 1;
    const gold = won ? WIN_GOLD : LOSS_GOLD;
    s.gold += gold;
    D.engine.commitSave();
    sub = `${won ? '+' : '-'}${won ? WIN_POINTS : before - after} ${t('klan puanı', 'clan points')} · +${gold} ${t('altın', 'gold')}`;
    if (s.guildId) void updateMyMember(s.guildId, myProfile(), after - before).catch(() => undefined);
  } else {
    sub = won
      ? t('Antrenmanı kazandın! Klan üyelerine meydan oku, puan topla.', 'Practice won! Challenge clanmates for points.')
      : t('Antrenmanda yenildin. Zamanlamanı çalış: yeşil bölge = MÜKEMMEL!', 'Practice lost. Aim for the green zone!');
  }
  q('duelResultTitle').textContent = won ? t('ZAFER!', 'VICTORY!') : t('YENİLGİ', 'DEFEAT');
  q('duelResult').classList.toggle('is-loss', !won);
  q('duelResultSub').textContent = sub;
  q('duelResult').hidden = false;
  q('duelStrike').hidden = true;
}

function closeDuel(): void {
  if (duel) cancelAnimationFrame(duel.raf);
  duel = null;
  void closeTopLayer(duelDlg);
  if (D.engine.getSave().guildId && D.isSignedIn()) {
    void run(loadHome);
  } else render();
}

export function initGuildUi(deps: GuildUiDeps): void {
  D = deps;
  dlg = document.getElementById('guildDialog') as HTMLDialogElement;
  body = document.getElementById('guildBody') as HTMLElement;
  duelDlg = document.getElementById('duelDialog') as HTMLDialogElement;
  if (!dlg || !body || !duelDlg) return;
  body.addEventListener('click', onClick);
  body.addEventListener('keydown', (e) => {
    if ((e as KeyboardEvent).key === 'Enter' && (e.target as HTMLElement).id === 'gSearch') {
      (body.querySelector('[data-g="search"]') as HTMLButtonElement | null)?.click();
    }
  });
  q('duelAtkBtn').addEventListener('click', onAttack);
  q('duelDefBtn').addEventListener('click', onGuard);
  q('duelSupBtn').addEventListener('click', onSuper);
  q('duelDoneBtn').addEventListener('click', closeDuel);
  q('duelFleeBtn').addEventListener('click', () => {
    if (!duel) return;
    if (!q('duelResult').hidden) {
      closeDuel();
      return;
    }
    if (window.confirm(t('Pes edersen yenilmiş sayılırsın. Emin misin?', 'Forfeit counts as a loss. Sure?'))) finish(true);
  });
  duelDlg.addEventListener('cancel', (e) => e.preventDefault());
  document.getElementById('clanBtn')?.addEventListener('click', openGuild);
  document.getElementById('clanBarBtn')?.addEventListener('click', openGuild);
  refreshClanBar();
}

/** Lobby clan bar: "Klanınız: …" or an invite to join. */
export function refreshClanBar(): void {
  if (!D) return;
  const s = D.engine.getSave();
  const txt = document.getElementById('clanBarText');
  const pts = document.getElementById('clanBarPts');
  const crest = document.getElementById('clanBarCrest');
  const badge = document.getElementById('clanBarBadge');
  if (!txt || !pts || !crest) return;
  if (badge) badge.textContent = t('Klan', 'Clan');
  if (s.guildId) {
    txt.textContent = `${t('Klanınız', 'Your clan')}: ${s.guildName ?? ''}${s.guildTag ? ` [${s.guildTag}]` : ''}`;
    crest.innerHTML = crestHtml(s.guildEmblem ?? 0);
  } else {
    txt.textContent = t('Bir klana katıl ya da kur!', 'Join or found a clan!');
    crest.innerHTML = crestHtml(2);
  }
  pts.textContent = `🏆 ${s.duelPoints ?? 0}`;
}
