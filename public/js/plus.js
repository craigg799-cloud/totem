// What's free and what's Plus. If a feature isn't one of these switches, it's free.
import { SETTINGS } from "./settings.js";
import { readJSON, writeJSON } from "./keys.js";

export const SWITCHES = Object.keys(SETTINGS.plus);
// Testers can turn a switch on for their own phone. Nothing else can, and nothing here takes money.
const tester = () => readJSON("testers") || {};
export const hasPlus = (name) => { if (!SWITCHES.includes(name)) throw new Error("No Plus switch called " + name); return SETTINGS.plus[name] === true || tester()[name] === true; };
export const setTester = (name, on) => { if (SWITCHES.includes(name)) writeJSON("testers", { ...tester(), [name]: !!on }); };
