// Small shared helpers: DOM, text, storage, settings, randomness and dates.
export const $ = id => document.getElementById(id);
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const fmt = n => Math.round(n).toLocaleString('en-US');
export const cap = s => s.replace(/\b[a-z]/g, c => c.toUpperCase());
export const hexA = (h, a) => { const n = parseInt(h.slice(1), 16); return `rgba(${n >> 16},${n >> 8 & 255},${n & 255},${a})`; };

export const store = {
  get(k, d) { try { const v = localStorage.getItem('lure:' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('lure:' + k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } }
};

export const settings = Object.assign({ sound: true, calm: false, relaxed: false, mode: 'daily', dev: false, devDay: 0 }, store.get('settings', {}));
if (settings.mode !== 'daily' && settings.mode !== 'unlimited') settings.mode = 'daily';
export const saveSettings = () => store.set('settings', settings);
export const calm = () => settings.calm || matchMedia('(prefers-reduced-motion: reduce)').matches;

// Seeded random number generator, so a daily dive is the same for everyone.
export const mulberry = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

export const LAUNCH = new Date(2026, 11, 16);
export const dkey = d => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
export const realDayNum = d => Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - LAUNCH) / 864e5) + 1;
// In developer mode the "today" can be shifted to preview other days.
export const dayNum = () => realDayNum(new Date()) + (settings.dev ? settings.devDay : 0);
export const dateOfNum = n => { const d = new Date(LAUNCH); d.setDate(d.getDate() + n - 1); return d; };
