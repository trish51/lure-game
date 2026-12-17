// Entry point: start the scene, wire the sound button, show the home screen.
import './config.js'; // first: settles developer mode before settings load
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
let ready = false;
async function boot(tries = 0) {
  try { await loadPrompts(); ready = true; $('beginBtn').classList.remove('wait'); toTitle(); }
  catch (e) {
    $('beginBtn').classList.add('wait');
    $('modeHint').textContent = 'Can’t reach the sea right now. Retrying…';
    setTimeout(() => boot(tries + 1), Math.min(10000, 1500 * (tries + 1)));
  }
}
// Block a dive until the prompts are in.
$('beginBtn').addEventListener('click', e => { if (!ready) { e.stopImmediatePropagation(); boot(); } }, true);
toTitle(); boot(); firstVisit();
