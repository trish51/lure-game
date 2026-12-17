// Screens and panels: home, menu, settings, how to play, packs, archive, stats, party, results.
import { PACKS, curve as fetchCurve } from './data.js';
import { $, esc, cap, store, settings, saveSettings, dayNum, realDayNum, dateOfNum } from './util.js';
import { T, tierOf, deal, dailyIds, idxOf, MAIN, OPEN } from './game/scoring.js';
import { CONFIG } from './config.js';
import { SFX } from './audio.js';
import { S, titleCam, initMotes } from './scene/scene.js';
import { G, newGame, hideAll, hud, show, stopTimers, countUp } from './game/game.js';

// ---------- home ----------
const HINT = { daily: 'Same 7 prompts for everyone today', unlimited: 'Random prompts, play as much as you like' };
export function setMode(m) {
  settings.mode = m; saveSettings();
  $('knob').style.transform = `translateX(${m === 'daily' ? 0 : 100}%)`;
  document.querySelectorAll('.seg button').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === m));
  const n = dayNum(), done = store.get('daily', {})[n];
  const devTag = settings.dev ? ` · dev day #${n}` : '';
  $('modeHint').textContent = (m === 'daily' && done && !settings.dev ? `Today's dive is done: ${done.pts} pts` : HINT[m]) + (m === 'daily' ? devTag : '');
  $('beginBtn').textContent = m === 'daily' && done && !settings.dev ? "See today's results" : 'Dive';
}
document.querySelectorAll('.seg button').forEach(b => b.onclick = () => { SFX.bloop(); setMode(b.dataset.m); });
export function toTitle() {
  stopTimers(); G.phase = null; G.ids = null; hideAll(); closeMenu(); closeSheet(); $('hud').classList.add('bare');
  S.markers = null; S.tag = null; S.speed = 1.5; S.camT = titleCam(); S.fishT = 80; S.lure = '#a8f4ff'; S.moonT = 1; S.inGame = false;
  setMode(settings.mode); show('title', true); setTimeout(() => { S.speed = 3; }, 1800);
}
export function daily(n) {
  n = n || dayNum(); const done = store.get('daily', {})[n];
  if (done && !settings.dev) return results(done);
  newGame('daily', dailyIds(n), 'Daily dive #' + n, null, n);
}
export const unlimited = () => newGame('unlimited', deal('unlimited', 7, OPEN()), 'Unlimited');
export const playPack = k => newGame(k === 'mzansi' ? 'mzansi' : 'pack', deal('pack:' + k, 7, idxOf(x => x === k)), PACKS[k], null, k);
$('beginBtn').onclick = () => { SFX.bloop(); settings.mode === 'unlimited' ? unlimited() : daily(); };

// ---------- menu ----------
const IC = {
  packs: '<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>',
  party: '<circle cx="8" cy="9" r="3"/><circle cx="16" cy="9" r="3"/><path d="M3 19c1-3 3-4 5-4s4 1 5 4M11 19c1-3 3-4 5-4s4 1 5 4"/>',
  arch: '<path d="M4 12a8 8 0 1 0 3-6.2M4 4v4h4"/><path d="M12 8v4l3 2"/>',
  stats: '<path d="M5 19V11M12 19V5M19 19v-6"/>',
  set: '<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .8-1 1.5M12 17h.01"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5h.01"/>',
  leave: '<path d="M10 5H5v14h5M14 8l4 4-4 4M18 12H9"/>'
};
function menuHTML() {
  const it = (k, t, s, fn) => `<button class="it" data-f="${fn}"><svg viewBox="0 0 24 24">${IC[k]}</svg><span><b>${t}</b><small>${s}</small></span></button>`;
  // during a dive, only what's useful mid-game, with leaving at the bottom
  if (G.ids && !G.done) return `<div class="sect">Help</div><div class="grp">${it('help', 'How to play', 'The rules', 'help')}${it('set', 'Settings', 'Sound, motion, timer', 'set')}</div>
     <div class="grp" style="margin-top:22px">${it('leave', 'Leave this dive', "Back to the surface. It won't count", 'leave')}</div>`;
  return `<div class="sect">Play</div><div class="grp">${it('packs', 'Themed packs', 'Food, places, fiction, Mzansi and more', 'packs')}${it('party', 'Party', 'Pass one phone around', 'party')}${it('arch', 'Archive', 'Replay earlier daily dives', 'arch')}</div>
     <div class="sect">You</div><div class="grp">${it('stats', 'My stats', 'Best and recent scores', 'stats')}</div>
     <div class="sect">Help</div><div class="grp">${it('help', 'How to play', 'The rules', 'help')}${it('set', 'Settings', 'Sound, motion, timer', 'set')}${it('info', 'Credits', 'Font and art', 'credits')}</div>`;
}
const MF = { leave: () => toTitle(), packs: () => packs(), party: () => partySetup(), arch: () => archive(), stats: () => stats(), help: () => howto(), set: () => settingsSheet(), credits: () => credits() };
$('mlist').onclick = e => { const b = e.target.closest('[data-f]'); if (!b) return; SFX.bloop(); closeMenu(); MF[b.dataset.f](); };
function openMenu() { $('mlist').innerHTML = menuHTML(); $('menu').classList.add('on'); $('scrim').classList.add('on'); }
export function closeMenu() { $('menu').classList.remove('on'); $('scrim').classList.remove('on'); }
$('menuBtn').onclick = () => { SFX.bloop(); openMenu(); }; $('mClose').onclick = closeMenu; $('scrim').onclick = closeMenu;

// ---------- sheets ----------
let lockSheet = false;
// Title and buttons stay put; only the middle content scrolls.
function sheet(html) {
  const c = $('sheetc'); c.innerHTML = html;
  const kids = [...c.children], head = [], foot = [];
  while (kids.length && (kids[0].tagName === 'H2' || kids[0].classList.contains('lead') || (kids[0].tagName === 'P' && kids.length > 2))) head.push(kids.shift());
  while (kids.length && kids[kids.length - 1].classList.contains('acts')) foot.unshift(kids.pop());
  if (kids.length) { const sb = document.createElement('div'); sb.className = 'sb'; kids.forEach(k => sb.appendChild(k)); c.insertBefore(sb, foot[0] || null); }
  show('sheet', true); c.querySelector('.sb') && (c.querySelector('.sb').scrollTop = 0);
}
export function closeSheet() { show('sheet', false); }
$('sheet').onclick = e => { if (e.target.id === 'sheet' && !lockSheet) closeSheet(); };
addEventListener('keydown', e => { if (e.key === 'Escape') { closeMenu(); if (!lockSheet) closeSheet(); } });
$('sheetc').addEventListener('click', e => { if (e.target.closest('[data-x]')) closeSheet(); });
const btn = (t = 'Got it') => `<div class="acts"><button class="btn pri wide" data-x>${t}</button></div>`;

function howto() {
  sheet(`<h2>How to play</h2>
  <div class="grp">
   <div class="row st"><span class="num">1</span><span>You get 7 prompts, like "Name a soup"</span></div>
   <div class="row st"><span class="num">2</span><span>Type any correct answer before the clock runs out</span></div>
   <div class="row st"><span class="num">3</span><span>The rarer your answer, the deeper it sinks and the more it scores</span></div>
   <div class="row st"><span class="num">4</span><span>Wrong guesses are free. Keep trying</span></div></div>
  <div class="tierline">${[0, 2, 3, 4, 1].map(i => `<span><i class="tdot" style="background:${T[i].c}"></i>${T[i].n} ${T[i].p}</span>`).join('')}</div>${btn()}`);
}
function archive() {
  const n = realDayNum(new Date()), d = store.get('daily', {}); let rows = '';
  for (let k = n; k >= Math.max(1, n - 60); k--) { const r = d[k]; rows += `<div class="row"><span>Dive #${k}<small>${dateOfNum(k).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })}</small></span><button class="sm" data-day="${k}" ${r ? 'style="color:var(--gold)"' : ''}>${r ? r.pts + ' pts' : 'Play'}</button></div>`; }
  sheet(`<h2>Archive</h2><div class="grp">${rows}</div>${btn('Close')}`);
  $('sheetc').querySelectorAll('[data-day]').forEach(b => b.onclick = () => daily(+b.dataset.day));
}
function packs() {
  const desc = { food: 'Dishes, drinks, sauces', nature: 'Animals, birds, trees', places: 'Countries, cities, landmarks', culture: 'Art, music, TV, games', everyday: 'Things around you', science: 'Space, metals, the body', fiction: 'Wizards, monsters, made-up places', mzansi: 'Proudly South African' };
  sheet(`<h2>Themed packs</h2><div class="grp">${Object.entries(PACKS).map(([k, n]) => `<div class="row"><span>${n}<small>${desc[k]}</small></span><button class="sm" data-pk="${k}">Play</button></div>`).join('')}</div>${btn('Close')}`);
  $('sheetc').querySelectorAll('[data-pk]').forEach(b => b.onclick = () => playPack(b.dataset.pk));
}
function stats() {
  const st = store.get('stats', { best: 0, games: 0, total: 0 }), h = store.get('history', []);
  sheet(`<h2>My stats</h2><div class="grp"><div class="row"><span>Dives played</span><b>${st.games}</b></div><div class="row"><span>Best score</span><b style="color:var(--gold)">${st.best}</b></div><div class="row"><span>Average</span><b>${st.games ? Math.round(st.total / st.games) : 0}</b></div></div>
  ${h.length ? `<div class="sect">Recent</div><div class="grp">${h.slice(0, 6).map(x => `<div class="row"><span>${esc(x.label)}<small>${new Date(x.when).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}</small></span><b>${x.pts}</b></div>`).join('')}</div>` : ''}${btn('Close')}`);
}
function settingsSheet() {
  const tg = (k, l, d) => `<div class="row"><span>${l}<small>${d}</small></span><button class="tg" data-s="${k}" aria-pressed="${!!settings[k]}" aria-label="${l}"></button></div>`;
  const dev = settings.dev ? `<div class="sect">Developer</div><div class="grp">
    <div class="row"><span>Daily dive day<small>Preview other days' dailies</small></span><span class="step"><button class="sm" data-dd="-1" aria-label="Previous day">−</button><b>#${dayNum()}</b><button class="sm" data-dd="1" aria-label="Next day">+</button></span></div>
    <div class="row"><span>Replay dailies<small>Dailies stay playable in dev mode</small></span><button class="sm" id="devReset">Clear daily results</button></div></div>` : '';
  sheet(`<h2>Settings</h2><div class="grp">${tg('sound', 'Sound', 'Soft chimes and splashes')}${tg('calm', 'Reduce motion', 'Fewer particles, calmer animation')}${tg('relaxed', 'Relaxed timer', '40 seconds instead of 25')}${CONFIG.showDevToggle ? tg('dev', 'Developer mode', 'Tools for testing') : ''}</div>${dev}${btn('Done')}`);
  $('sheetc').querySelectorAll('[data-s]').forEach(b => b.onclick = () => { const k = b.dataset.s; settings[k] = !settings[k]; saveSettings(); $('sndw').style.display = settings.sound ? '' : 'none'; if (k === 'calm') initMotes(); if (k === 'dev') { if (!settings.dev) settings.devDay = 0; saveSettings(); settingsSheet(); setMode(settings.mode); return; } b.setAttribute('aria-pressed', settings[k]); });
  $('sheetc').querySelectorAll('[data-dd]').forEach(b => b.onclick = () => { settings.devDay += +b.dataset.dd; saveSettings(); settingsSheet(); setMode(settings.mode); });
  const r = $('devReset'); if (r) r.onclick = () => { store.set('daily', {}); r.textContent = 'Cleared'; setMode(settings.mode); };
}
function credits() { sheet(`<h2>Credits</h2><div class="grp"><div class="row"><span>Illustration and animation<small>Drawn in code for Lure</small></span></div><div class="row"><span>Font<small>Outfit, SIL Open Font Licence</small></span></div></div>${btn('Close')}`); }

// ---------- party ----------
let pnames = ['Player 1', 'Player 2'], pcount = 5;
function partySetup() {
  const draw = () => {
    sheet(`<h2>Party</h2><p class="lead">Pass one phone around. Everyone answers the same prompt, no repeats. Highest score wins.</p>
    <div class="pgrid">${pnames.map((n, i) => `<div class="pin"><input type="text" data-i="${i}" value="${esc(n)}" maxlength="14" aria-label="Player ${i + 1} name">${pnames.length > 2 ? `<button data-rm="${i}" aria-label="Remove ${esc(n)}">×</button>` : ''}</div>`).join('')}${pnames.length < 8 ? '<button class="padd" id="pAdd">+ Add player</button>' : ''}</div>
    <div class="row" style="padding:12px 2px"><span>Prompts</span><span class="seg2">${[3, 5, 7].map(n => `<button data-n="${n}" aria-pressed="${n === pcount}">${n}</button>`).join('')}</span></div>
    <div class="acts"><button class="btn pri" id="pGo">Start</button><button class="btn sec" data-x>Cancel</button></div>`);
    $('sheetc').querySelectorAll('input[data-i]').forEach(x => x.oninput = () => { pnames[x.dataset.i] = x.value; });
    $('sheetc').querySelectorAll('[data-rm]').forEach(b => b.onclick = () => { pnames.splice(+b.dataset.rm, 1); draw(); });
    $('sheetc').querySelectorAll('[data-n]').forEach(b => b.onclick = () => { pcount = +b.dataset.n; draw(); });
    const a = $('pAdd'); if (a) a.onclick = () => { pnames.push('Player ' + (pnames.length + 1)); draw(); };
    $('pGo').onclick = () => newGame('party', deal('party', pcount, MAIN()), 'Party', pnames.map((n, i) => n.trim() || 'Player ' + (i + 1)));
  };
  draw();
}
export function handoff(pl, go) {
  hideAll(); hud(); S.camT = pl.depth; S.fishT = pl.depth; S.markers = null; lockSheet = true;
  sheet(`<p class="lead" style="margin:0">Pass the phone to</p><h2 style="font-size:36px;margin:2px 0 14px">${esc(pl.n)}</h2>
   <div class="grp">${G.players.map(x => `<div class="row"><span>${esc(x.n)}</span><b>${x.pts}</b></div>`).join('')}</div>
   <div class="acts"><button class="btn pri wide" id="hGo">Ready</button></div>`);
  $('hGo').onclick = () => { lockSheet = false; go(); };
}
export function partyEnd() {
  const ps = G.players.map((x, i) => ({ ...x, i })).sort((a, b) => b.pts - a.pts); $('hud').classList.add('bare');
  sheet(`<p class="lead" style="margin:0;color:var(--gold)">Winner</p><h2 style="font-size:36px;margin:2px 0 14px">${esc(ps[0].n)}</h2>
   <div class="grp">${ps.map((x, r) => `<button class="row prow" data-p="${x.i}"><span>${r + 1}. ${esc(x.n)}<small>${x.res.map(q => `<i class="tdot" style="width:8px;height:8px;margin-right:4px;background:${tierOf(q.ti).c}"></i>`).join('')}</small></span><b>${x.pts}<em class="chev">›</em></b></button>`).join('')}</div>
   <p class="hint">Tap a player to see their answers</p>
   <div class="acts two"><button class="btn pri wide" id="pAgain">Play again</button><button class="btn sec" id="pAll">All answers</button><button class="btn sec" id="pHome">Home</button></div>`);
  $('sheetc').querySelectorAll('.prow').forEach(b => b.onclick = () => playerAnswers(+b.dataset.p));
  $('pAll').onclick = allAnswers;
  $('pAgain').onclick = () => newGame('party', deal('party', G.ids.length, MAIN()), 'Party', G.players.map(p => p.n));
  $('pHome').onclick = toTitle;
}
const ansRow = (r, who) => `<div><i style="background:${tierOf(r.ti).c};box-shadow:0 0 8px ${tierOf(r.ti).c}"></i><span>${esc(r.a ? cap(r.a) : '—')}<small>${esc(who)}</small></span><b style="color:${tierOf(r.ti).c}">+${r.pts}</b></div>`;
function playerAnswers(i) {
  const p = G.players[i];
  sheet(`<h2>${esc(p.n)}</h2><p class="lead" style="margin:-4px 0 10px">${p.pts} pts</p>
   <div class="alist glass">${p.res.map(r => ansRow(r, r.q.replace(/^Name /, ''))).join('')}</div>
   <div class="acts two"><button class="btn sec wide" id="pBack">Back</button></div>`);
  $('pBack').onclick = partyEnd;
}
function allAnswers() {
  sheet(`<h2>All answers</h2>
   ${G.ids.map((_, k) => `<div class="qblock"><p class="qh">${esc((G.players[0].res[k] || {}).q || '')}</p><div class="alist glass">${G.players.map(p => p.res[k] ? ansRow(p.res[k], p.n) : '').join('')}</div></div>`).join('')}
   <div class="acts two"><button class="btn sec wide" id="pBack">Back</button></div>`);
  $('pBack').onclick = partyEnd;
}

// ---------- results ----------
export async function results(rec) {
  hideAll(); $('hud').classList.add('bare'); S.camT = -30; S.moonT = 0;
  if (G.saved) { await G.saved; G.saved = null; } // include this dive in today's real scores
  const cv = await fetchCurve(rec), sims = cv && cv.scores.length ? cv.scores : [rec.pts];
  const note = !cv ? 'Could not reach the server to compare scores.' : cv.real ? `Compared with ${cv.n.toLocaleString('en-US')} divers today.` : 'Compared with estimated divers until more people play.';
  const below = sims.filter(s => s < rec.pts).length + sims.filter(s => s === rec.pts).length / 2, pct = Math.round(below / sims.length * 100);
  const chip = pct >= 50 ? `Top ${Math.max(1, 100 - pct)}%` : `Beat ${pct}%`;
  const MX = Math.max(700, rec.pts), NB = Math.ceil(MX / 10) + 1, bins = new Array(NB).fill(0);
  for (const s of sims) bins[Math.min(NB - 1, Math.round(s / 10))]++;
  const sm = bins.map((_, i) => { let a = 0, w = 0; for (let k = -3; k <= 3; k++) { const j = i + k; if (j < 0 || j >= NB) continue; const g = Math.exp(-(k * k) / 4); a += bins[j] * g; w += g; } return a / w; });
  const mx = Math.max(...sm), sc = 700 / MX, pts = sm.map((v, i) => `${(i * 10 * sc).toFixed(1)},${(66 - v / mx * 58).toFixed(1)}`);
  const yx = rec.pts * sc, yy = 66 - sm[Math.min(NB - 1, Math.round(rec.pts / 10))] / mx * 58;
  const curve = `<svg viewBox="-8 0 716 72" preserveAspectRatio="none" role="img" aria-label="How your score compares"><defs><linearGradient id="cg" x1="0" x2="1"><stop offset="0" stop-color="#a9c3d3"/><stop offset=".35" stop-color="#2ee6d6"/><stop offset=".7" stop-color="#a78bfa"/><stop offset="1" stop-color="#ffc857"/></linearGradient><linearGradient id="cf" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#2ee6d6" stop-opacity=".2"/><stop offset="1" stop-color="#2ee6d6" stop-opacity="0"/></linearGradient></defs>
   <path d="M0,66 L${pts.join(' L')} L700,66Z" fill="url(#cf)"/><polyline points="${pts.join(' ')}" fill="none" stroke="url(#cg)" stroke-width="2.5" vector-effect="non-scaling-stroke"/>
   <line x1="${yx}" x2="${yx}" y1="${yy}" y2="66" stroke="#ffc857" stroke-width="2" stroke-dasharray="3 4" vector-effect="non-scaling-stroke"/><circle cx="${yx}" cy="${yy}" r="5" fill="#ffc857"/></svg>`;
  const label = rec.mode === 'daily' ? `Daily dive #${rec.num}` : rec.label;
  $('res').innerHTML = `<div class="w">
   <div class="rh"><div><div class="k">${esc(label)}</div><b><span id="rsc">0</span><small>pts</small></b></div><span class="chip">${chip}</span></div>
   ${curve}
   <div class="alist glass">${rec.res.map(r => `<div><i style="background:${tierOf(r.ti).c};box-shadow:0 0 8px ${tierOf(r.ti).c}"></i><span>${esc(r.a ? cap(r.a) : '—')}<small>${esc(r.q.replace(/^Name /, ''))}</small></span><b style="color:${tierOf(r.ti).c}">+${r.pts}</b></div>`).join('')}</div>
   <div class="racts"><button class="btn pri wide" id="rAgain">Dive again</button><button class="btn sec" id="rCopy">Share</button><button class="btn sec" id="rHome">Home</button></div>
   <p class="note">${note}</p></div>`;
  show('res', true); countUp(v => { $('rsc').textContent = v; }, 0, rec.pts, 1200);
  $('rCopy').onclick = e => copy(shareText(label, rec), e.target);
  $('rAgain').onclick = () => rec.mode === 'mzansi' ? playPack('mzansi') : rec.mode === 'pack' && rec.num ? playPack(rec.num) : unlimited();
  $('rHome').onclick = toTitle;
}
function shareText(label, rec) { return `lure · ${label} · ${rec.pts} pts\n${rec.res.map(r => tierOf(r.ti).e).join('')}` + (/(^|\.)(craftedbyv\.com|vercel\.app)$/.test(location.hostname) ? '\n' + location.origin + location.pathname : ''); }
async function copy(txt, b) {
  try { await navigator.clipboard.writeText(txt); b.textContent = 'Copied'; }
  catch (e) { let ta = document.querySelector('#res textarea'); if (!ta) { ta = document.createElement('textarea'); ta.rows = 3; ta.className = 'copybox'; b.closest('.racts').after(ta); } ta.value = txt; ta.select(); b.textContent = 'Copy below'; }
}
export const firstVisit = () => { if (!store.get('seen', false)) { store.set('seen', true); setTimeout(howto, 900); } };
