# Challenge Sets: Google Sheet template

Each CSV here (100 puzzles each: 34 easy, 33 medium, 33 hard; 600 total) becomes **one tab** in your Google Sheet. The tab names must match the file names:
`Atbash`, `Caesar`, `Baconian`, `Porta`, `Aristocrat`, `Cryptarithm`.

| Column | What to put |
|---|---|
| `level` | `easy`, `medium` or `hard` |
| `plaintext` | The secret message (the answer). The app encrypts it for you. |
| `ciphertext` | Optional. Leave blank so the app encrypts it, or paste your own. |
| `key` | **Caesar:** the shift number · **Porta:** the keyword · **Baconian:** two symbols like `●○`, or `letters` (A–M vs N–Z disguise) · **Aristocrat:** optional letters of the answer to give away, like `E T` (or cipher=plain pairs like `Q=E` if you typed your own ciphertext) · **Cryptarithm:** optional digits to give away, like `M=1` |
| `hint` | Optional hint text |
| *(order)* | Rows unlock in order within each level, 10 at a time (15 for Cryptarithm). Put the easiest of each level first. |
| `points` | Optional. Defaults to the rules-doc value for that cipher and level. |

**Cryptarithm:** put the puzzle in `ciphertext`, like `SEND + MORE = MONEY`. The real test gives **no** digits, so pick puzzles with exactly one answer (the admin dashboard's Content tab flags ones that don't work). `key` can give away digits for beginners, but that isn't how the test works.

## Hook it up
1. **Easiest:** upload `Codebusters-Challenge-Sets.xlsx` to Google Drive, open it, and choose File → Save as Google Sheets. All 6 tabs come along.
   (Or create a sheet and use File → Import for each CSV with "Insert new sheet(s)".)
2. Share → General access → **Anyone with the link → Viewer**.
3. Copy the ID from the URL `https://docs.google.com/spreadsheets/d/<THIS PART>/edit` into `GOOGLE_SHEET_ID` in `src/config.ts`.
4. Push to GitHub. Edits to the sheet show up on the site immediately, with no redeploy needed.
