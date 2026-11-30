# 🕵️ Codebusters Academy

A free, fun, self-paced trainer for the Science Olympiad **Codebusters** event (2027 rules), built for kids ages 10–12.

**Learning path (easiest → hardest):** Atbash → Caesar → Baconian → Porta → Cryptarithm → Aristocrat

## Features
- **Learn:** a kid-friendly lesson, a worked example, a "try it yourself" encoder and hand-picked YouTube videos for each cipher
- **Practice:** unlimited auto-generated puzzles at Easy, Medium and Hard. The next level unlocks after 3 solves. Includes instant checking, hints, reveal-a-letter and stars
- **Quick Quiz:** multiple-choice and fill-in-the-blank questions (fact and generated) for each cipher, plus a mixed quiz
- **Challenge Sets:** 90 hand-picked puzzles (15 per cipher) loaded from a Google Sheet (one tab per cipher), with the same set built in as a fallback
- **Timed Aristocrat:** a bonus-point drill using the real formula, `(600 − seconds) / 5`
- **Mock Test:** a mini version (10 questions, 20 minutes) or a full one (20 questions, 40 minutes, 6 of them multiple choice or fill in the blank), scored like the event
- **Print / PDF:** worksheets for any cipher, level and count, with an answer key, plus a printable reference sheet
- **Rewards:** points, stars, a daily streak, badges and confetti 🎉
- **Privacy-first:** no login, progress saved only in the browser, and YouTube loads in privacy-enhanced mode only after a click

## 🔓 Unlock all levels (URL flag)
Levels unlock as kids progress, 3 solves per level. To skip ahead, **add `?unlock=all` to any link**:

```
https://kapch1980.github.io/codebusters/?unlock=all
https://kapch1980.github.io/codebusters/#/learn/aristocrat?tab=practice&unlock=all
```

It's remembered on that device. Use `?unlock=off` to lock the levels again. Useful for coaches, parents, experienced kids and testing.
(Also available as a checkbox on the **My progress** page.)

## 👀 Visit counter
The footer shows the total number of visits, counted once per browser session and only on the live site.
GitHub Pages has no server, so it uses the free [Abacus](https://abacus.jasoncameron.dev) counter API (no cookies, no personal data).
Configure or disable it with `VISIT_COUNTER` in `src/config.ts`.

## Develop
```bash
npm install
npm run dev      # http://localhost:5173
npm test         # cipher + generator tests
npm run build    # outputs dist/
```

## Customize
| What | Where |
|---|---|
| Videos per cipher | `src/data/catalog.ts` (`videos: [{ id: '<YouTube ID>', ... }]`) |
| Lesson text and tips | `src/data/catalog.ts` |
| Quotes and fun facts used in puzzles | `src/data/quotes.ts` |
| Google Sheet ID, ads, unlock rule | `src/config.ts` |
| Sheet format and sample sets | `sheet-template/` (see its README) |

## Deploy (GitHub Pages)
A GitHub Actions workflow (`.github/workflows/deploy.yml`) tests, builds and deploys every push to `main`.
One-time setup: repo **Settings → Pages → Source: GitHub Actions**.

## Ads (later)
Set `ADS.enabled` in `src/config.ts` and add the AdSense script to `index.html`. Because the audience is under 13,
ads must be **child-directed / non-personalized** under COPPA. The ad slot already requests non-personalized ads.
You will also need a privacy policy page before enabling ads.

## Adding login later
All saving goes through the `ProgressStore` interface in `src/lib/progress.ts`. Add a cloud-backed store
(for example Firebase or Supabase with parent sign-in) and swap `activeStore`. Nothing else needs to change.
