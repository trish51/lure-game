// Project settings.
// Developer mode stays hidden from players. Open the site once with ?dev on the end
// (lure.craftedbyv.com/?dev) to unlock it on that device; ?dev=off hides it again.
const q = new URLSearchParams(location.search);
try {
  if (q.get('dev') === 'off') localStorage.removeItem('lure:devUnlocked');
  else if (q.has('dev')) localStorage.setItem('lure:devUnlocked', '1');
} catch (e) { /* storage unavailable */ }
let unlocked = false;
try { unlocked = localStorage.getItem('lure:devUnlocked') === '1'; } catch (e) { /* storage unavailable */ }
export const CONFIG = { showDevToggle: unlocked };
// Without the unlock, developer mode is always off.
if (!unlocked) try { const s = JSON.parse(localStorage.getItem('lure:settings') || '{}'); if (s.dev) { s.dev = false; localStorage.setItem('lure:settings', JSON.stringify(s)); } } catch (e) { /* ignore */ }
