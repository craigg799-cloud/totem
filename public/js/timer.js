// Sound, buzz and keeping the screen awake. Times are kept as the moment they end, so a locked phone never throws them off.
let sound = null, lock = null;
const wake = () => { try { sound ||= new (globalThis.AudioContext || globalThis.webkitAudioContext)(); if (sound.state === "suspended") sound.resume(); } catch (e) {} };
document.addEventListener("pointerdown", wake, { passive: true });                     // phones only allow sound after a tap
export function chime(notes = [880, 880, 1320], loud = 0.3) {
  try { wake(); notes.forEach((f, i) => { const o = sound.createOscillator(), g = sound.createGain(), t = sound.currentTime + i * 0.3; o.frequency.value = f; o.connect(g); g.connect(sound.destination); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(loud, t + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t + 0.26); o.start(t); o.stop(t + 0.28); }); } catch (e) {}
}
export const buzz = (pattern = [300, 120, 300]) => { try { navigator.vibrate?.(pattern); } catch (e) {} };
export async function stayAwake(on) {
  try { if (on && !lock && navigator.wakeLock && !document.hidden) { lock = await navigator.wakeLock.request("screen"); lock.addEventListener("release", () => { lock = null; }); } else if (!on && lock) { const l = lock; lock = null; await l.release(); } } catch (e) {}
}
// Reading out loud uses only voices that live on the phone, so nothing is sent anywhere. No such voice means no switch for it.
const voice = () => { try { const v = speechSynthesis.getVoices().filter((x) => x.localService && /^en/.test(x.lang)); return v.find((x) => x.lang.replace("_", "-") === "en-GB") || v[0] || null; } catch (e) { return null; } };
voice();                                                                                // phones load their voices the first time they're asked
export const canSpeak = () => !!voice();
export function speak(text) { try { speechSynthesis.cancel(); const v = text && voice(); if (!v) return; const u = new SpeechSynthesisUtterance(text); u.voice = v; u.lang = v.lang; u.rate = 0.95; speechSynthesis.speak(u); } catch (e) {} }
export const clock = (sec) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, "0")}`;
export const left = (end) => Math.max(0, Math.ceil((end - Date.now()) / 1000));

// A ring that empties. share is how much is left, 0 to 1.
const R = 54, AROUND = 2 * Math.PI * R;
export const ring = (id, big, small) => `<div class="ring" id="${id}"><svg viewBox="0 0 120 120" aria-hidden="true"><circle class="track" cx="60" cy="60" r="${R}"/><circle class="run" cx="60" cy="60" r="${R}" stroke-dasharray="${AROUND}" stroke-dashoffset="0" transform="rotate(-90 60 60)"/></svg><div class="ring-in"><small>${small}</small><b>${big}</b></div></div>`;
export function setRing(el, share, text) { if (!el) return; el.querySelector(".run").style.strokeDashoffset = AROUND * (1 - Math.max(0, Math.min(1, share))); el.querySelector("b").textContent = text; }
