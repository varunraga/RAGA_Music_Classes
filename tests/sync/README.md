# Sync tests

Automated checks for the Google Drive sync of the RAGA Music Classes app. Each "phone" is a separate browser
context (Pixel 7 profile) talking to a simulated Google Drive (`FakeDrive` in `harness.js`), so no real Google account is used.

## Run

```
npm i playwright && npx playwright install chromium
cd <repo root> && python3 -m http.server 8767 &       # serve index.html
node tests/sync/scenarios.js            # all scenarios, or: node tests/sync/scenarios.js T1,T6
node tests/sync/scenarios-phase5.js     # Last synced, Sync details, Undo / Restore, two tabs
node tests/sync/nowcard.js               # what is typed on the Now class card reaches the other device (tanpura playing, open box, pop-up, Heads Up)
node tests/sync/fuzz.js 1,2,3 45        # random runs: seeds, steps per run
```

Set `RAGA_APP` to test another address. The scenarios take about 15 minutes in total.

- `scenarios.js`: two to three phones, one situation per scenario (idle pull, offline edit, simultaneous saves,
  different fields, clock skew, new IDs, deletes, old-version phone, 2,000 classes, three devices, two tabs).
- `fuzz.js`: three phones make random edits, new classes, deletes and syncs; every run must end with identical data on all phones and no last edit lost.
- Google sign-in itself is not simulated.
