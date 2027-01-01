// Everything is saved in kilos and centimetres. Pounds, feet and inches are only ever a way of showing and typing it.
const KG = 0.45359237, CM = 2.54;
const tidy = (x, step) => Math.round(x / step) * step;
export const kgToLb = (kg) => kg / KG, lbToKg = (lb) => lb * KG, cmToIn = (cm) => cm / CM, inToCm = (i) => i * CM;
export const num = (x, places = 1) => String(+(+x).toFixed(places));                                   // 82.50 reads 82.5, and 80.0 reads 80
export const weight = (kg, units) => units === "imperial" ? `${num(tidy(kgToLb(kg), 0.5))} lb` : `${num(tidy(kg, 0.01), 2)} kg`;
export const length = (cm, units) => units === "imperial" ? `${num(cmToIn(cm))} in` : `${num(cm)} cm`;
export const height = (cm, units) => { if (units !== "imperial") return `${num(cm, 0)} cm`; const i = Math.round(cmToIn(cm)); return `${Math.floor(i / 12)} ft ${i % 12} in`; };
export const typed = (text) => { const t = String(text ?? "").trim().replace(",", "."); if (!t) return null; const n = Number(t); return Number.isFinite(n) ? n : NaN; };   // blank is null, nonsense is NaN
