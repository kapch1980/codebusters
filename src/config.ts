/**
 * ─── SITE SETTINGS ───────────────────────────────────────────────────────────
 * Everything a parent/coach is likely to change lives here.
 */

/**
 * Google Sheet with hand-picked "Challenge Sets".
 * 1. Make a Google Sheet with one tab per cipher (tab names below). Import the CSVs from /sheet-template.
 * 2. Share → "Anyone with the link" → Viewer.
 * 3. Paste the ID (the long part of the URL between /d/ and /edit) here.
 * Leave empty to use the built-in sample sets bundled with the app.
 */
export const GOOGLE_SHEET_ID = '';

export const SHEET_TABS = {
  atbash: 'Atbash',
  caesar: 'Caesar',
  baconian: 'Baconian',
  porta: 'Porta',
  cryptarithm: 'Cryptarithm',
  aristocrat: 'Aristocrat',
} as const;

/**
 * Google AdSense (off for now).
 * This site is for kids under 13, so ads MUST be served as child-directed / non-personalized (COPPA).
 * When enabling: also add the AdSense <script> to index.html and mark the site as child-directed in AdSense.
 */
export const ADS = {
  enabled: false,
  client: 'ca-pub-XXXXXXXXXXXXXXXX',
  slots: { banner: '0000000000', sidebar: '0000000000' },
  showPlaceholders: false, // set true to see where ads would go while designing
};

/** How many solves on a level before the next level unlocks. */
export const SOLVES_TO_UNLOCK = 3;

/**
 * Challenge Sets open in batches per level: the first batch is open, and solving that many at a level
 * opens the next batch. (?unlock=all opens everything.)
 */
export const CHALLENGE_BATCH: Partial<Record<string, number>> & { default: number } = { default: 10, cryptarithm: 15 };

/**
 * Visit counter (shown in the footer). GitHub Pages has no server, so this uses the free
 * Abacus counter API (https://abacus.jasoncameron.dev): no cookies, no personal data, just a number.
 * Each browser tab session counts once. Only the live site counts; local dev just reads the number.
 */
export const VISIT_COUNTER = {
  enabled: true,
  namespace: 'codebusters-academy-kapch1980',
  key: 'visits',
};

/**
 * URL feature flag: add ?unlock=all to any page link to unlock every level on that device
 * (great for coaches, parents and experienced kids). ?unlock=off locks them again.
 *   https://kapch1980.github.io/codebusters/?unlock=all
 *   https://kapch1980.github.io/codebusters/#/learn/porta?unlock=all
 */
export const UNLOCK_PARAM = 'unlock';

/**
 * Optional Google login ("Log in to save your progress") + admin dashboard, powered by Firebase.
 * Leave apiKey empty and the site works exactly as before, with no login button and progress on the device only.
 * Setup steps: docs/FIREBASE_SETUP.md. (Firebase web config is meant to be public; security comes from firestore.rules.)
 * Admins are NOT listed here (this repo is public). Add them in Firestore: collection `admins`, document ID = their Gmail.
 */
export const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyCQY0PXuok6gkFjYSva9jxB6BUBLnk1eIk',
  authDomain: 'codebusters-academy-7f086.firebaseapp.com',
  projectId: 'codebusters-academy-7f086',
  appId: '1:833396941111:web:758fb3565e29b027f1bab2',
};

/** `npm run dev:emu` sets this to use the local Firebase emulators (no real project needed). */
export const USE_FIREBASE_EMULATOR = import.meta.env.VITE_FIREBASE_EMULATOR === '1';

export const CLOUD_ENABLED = USE_FIREBASE_EMULATOR || !!FIREBASE_CONFIG.apiKey;

/** Official sample questions (public PDF from the event organizers), linked from Reference + Mock Test. */
export const OFFICIAL_SAMPLE_URL = 'https://drive.google.com/file/d/1UdI3MbDG1nCkwYoT_wumDIsTq_LFHC60/view';
