// The one settings file. Everything after the equals sign is plain JSON, so keep the double quotes and no comments in there.
// address: where the public app lives. It works with or without a slash at the end.
//          When you buy the real domain, change this line and nothing else.
// name:    what the app is called on screen, in case the trademark check changes it.
// contact: an email address for feedback. Empty leaves the button out, and people share or copy their message instead.
// plus:    what TOTEM Plus covers. All off. Nothing is on sale and there is no payment code in this app.
// beta:    scanner is the posture scan, which shows a "beta" label. hideLines leaves out any of its lines that don't hold steady in the scanner's test, by name, for example ["hipTiltDeg"].
// rating:  the build rating on Progress. It stays off until the scanner has passed its test on real phones (job 38).
export const SETTINGS = {
  "address": "https://totem-fitness.netlify.app",
  "name": "TOTEM",
  "contact": "",
  "plus": {
    "weeklyPlan": false,
    "recipes": false,
    "autoShop": false,
    "programmes": false,
    "skills": false,
    "scanHistory": false,
    "checklist": false,
    "figure": false
  },
  "beta": { "scanner": true, "hideLines": [] },
  "rating": false
};
