# Turn on "Log in to save your progress" + the admin dashboard

Login is **optional** for visitors. Without it, the site works exactly as before. This takes about 10 minutes and is free (Firebase Spark plan).

## 1. Create the Firebase project
1. Go to https://console.firebase.google.com, sign in with your **personal** Google account, and click **Add project**. Name it something like `codebusters-academy` (Google Analytics: off).
2. On the project home, click the **Web** icon `</>` to add a web app (no hosting needed). Copy the `firebaseConfig` values.
3. Paste `apiKey`, `authDomain`, `projectId` and `appId` into `FIREBASE_CONFIG` in `src/config.ts`.
   These values are public by design. Security comes from the rules in step 3.

## 2. Turn on Google sign-in
1. **Build → Authentication → Get started → Sign-in method → Google → Enable.** Pick a support email and save.
2. **Authentication → Settings → Authorized domains → Add domain:** `kapch1980.github.io` (plus any custom domain later).

## 3. Create the database and lock it down
1. **Build → Firestore Database → Create database →** choose a location near you, then **production mode**.
2. **Firestore → Rules:** replace everything with the contents of [`firestore.rules`](../firestore.rules) and click **Publish**.
   (CLI alternative: `firebase deploy --only firestore:rules --project <your-project-id>`.)

## 4. Make yourself an admin
Admins are kept **in the database, not in this public repo**.
In **Firestore → Data**: **Start collection** → ID `admins` → add one document per admin, where the **Document ID is the exact Gmail address**
(add any field, e.g. `role` = `admin`). Repeat for each admin.

## 5. Deploy
Commit and push. Then open the site, click **💾 Log in to save your progress**, and an **📊 Admin** link appears in the menu for admins (`/#/admin`).

---

## What gets stored
| Where | What | Who can read it |
|---|---|---|
| `users/{uid}` | Name, email, photo, practice progress, totals | That user and admins |
| `daily/{date}` | Anonymous counters: sessions, solves, stars, give-ups per cipher and level | Admins only |
| `admins/{email}` | Marks an admin | Only that admin (to check themselves) |

Nothing is stored for visitors who don't log in, except anonymous counts.
**Known limit:** anyone can bump the anonymous counters (that's how anonymous counting works). The rules only allow known counter names,
so the worst case is inflated numbers, never exposed data.

## Try it locally without a Firebase project (emulators)
```bash
npm run emulators                              # terminal 1 (needs Java 17+)
npm run dev:emu                                # terminal 2 → http://localhost:5173
sh scripts/seed-emulator.sh admin@example.com  # make a test admin
```
In the browser console: `__emuSignIn('admin@example.com')` signs in without the popup (emulator only).
If you change counter keys, run `npm run rules` to regenerate `firestore.rules`.
