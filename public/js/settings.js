// The one settings file. Everything after the equals sign is plain JSON, so keep the double quotes and no comments in there.
// address: where the public app lives, for example "https://totem-app.pages.dev/". Leave it empty until you have one.
//          When you buy the real domain, change this line and nothing else.
// name:    what the app is called on screen, in case the trademark check changes it.
// contact: an email address for feedback. Empty leaves the button out, and people share or copy their message instead.
// plus:    what TOTEM Plus covers. All off. Nothing is on sale and there is no payment code in this app.
// beta:    features that show a "beta" label.
// rating:  the build rating on Progress. It stays off until the scanner has passed its test on real phones (job 38).
export const SETTINGS = {
  "address": "",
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
  "beta": { "scanner": true },
  "rating": false
};
