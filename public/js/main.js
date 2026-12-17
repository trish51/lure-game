// Entry point: start the scene, wire the sound button, show the home screen.
import { $, settings, saveSettings } from './util.js';
import { SFX } from './audio.js';
import { startScene } from './scene/scene.js';
import { toTitle, firstVisit } from './ui.js';
import { loadPrompts } from './data.js';

const sndIcon = () => { $('sndw').style.display = settings.sound ? '' : 'none'; };
$('sndBtn').onclick = () => { settings.sound = !settings.sound; saveSettings(); sndIcon(); SFX.bloop(); };
sndIcon();
// keep the page pinned when the keyboard opens
addEventListener('focusin', () => setTimeout(() => { window.scrollTo(0, 0); if (document.scrollingElement) document.scrollingElement.scrollTop = 0; }, 50));

startScene();
// Prompts load from the server; until then the Dive button waits.
async function boot(tries = 0) {
  const btn = $('beginBtn'); btn.disabled = true;
  try { await loadPrompts(); btn.disabled = false; toTitle(); }
  catch (e) {
    $('modeHint').textContent = 'Can’t reach the sea right now. Retrying…';
    setTimeout(() => boot(tries + 1), Math.min(15000, 2000 * (tries + 1)));
  }
}
toTitle(); boot(); firstVisit();
