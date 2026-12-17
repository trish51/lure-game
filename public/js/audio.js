// Soft synthesized sounds, no audio files needed.
import { settings } from './util.js';

let AC = null;
function tone(f, d = .15, type = 'sine', v = .06, f2, delay = 0) {
  if (!settings.sound) return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    if (AC.state === 'suspended') AC.resume();
    const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime + delay;
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .015); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + d + .05);
  } catch (e) { /* audio unavailable */ }
}
export const SFX = {
  tick: () => tone(1050, .06, 'sine', .03),
  wrong: () => tone(260, .22, 'sine', .05, 150),
  drop: () => tone(700, .9, 'sine', .045, 140),
  cross: j => tone([520, 0, 660, 784, 988][j] || 520, .18, 'sine', .035),
  land: ti => { const b = [392, 494, 523, 659, 784][ti] || 262; tone(b, .9, 'sine', .06); tone(b * 1.5, 1.1, 'sine', .035, null, .09); tone(b * 2, 1.3, 'sine', .02, null, .18); },
  miss: () => tone(300, .7, 'sine', .04, 140),
  bloop: () => tone(440, .18, 'sine', .04, 880),
  splash: () => { tone(900, .4, 'triangle', .025, 200); tone(300, .5, 'sine', .03, 120, .05); },
  go: () => { tone(660, .12, 'sine', .04); tone(990, .25, 'sine', .035, null, .1); }
};
