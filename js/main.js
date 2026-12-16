// Entry point: start the scene, wire the sound button, show the home screen.
import { $, settings, saveSettings } from './util.js';
import { SFX } from './audio.js';
import { startScene } from './scene/scene.js';
import { toTitle, firstVisit } from './ui.js';

const sndIcon = () => { $('sndw').style.display = settings.sound ? '' : 'none'; };
$('sndBtn').onclick = () => { settings.sound = !settings.sound; saveSettings(); sndIcon(); SFX.bloop(); };
sndIcon();
// keep the page pinned when the keyboard opens
addEventListener('focusin', () => setTimeout(() => { window.scrollTo(0, 0); if (document.scrollingElement) document.scrollingElement.scrollTop = 0; }, 50));

startScene();
toTitle();
firstVisit();
