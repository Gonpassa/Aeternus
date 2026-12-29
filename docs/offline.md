# Opening Aeternus with no signal

A service worker and a web app manifest let Aeternus open on a phone with no signal.
The worker is `client/sw/serviceWorker.js`; `client/sw/precachePlugin.ts` fills in the list of built files and a version when `npm run build` runs, and writes `client/dist/sw.js`.
Only the production build has a worker; the dev server has none.

## What is kept on the phone

- The built client files, kept the first time the app is opened with signal.
- The workout plan and the open workout with the next routine (`GET /api/workouts/plan` and `GET /api/workouts/state`). The worker asks the network first and shows the kept copy after 4 seconds or on failure.
- Sets logged with no signal wait in the Workouts outbox (`aeternus.workouts.outbox`) and are sent when signal returns.
- A first weight typed on an exercise with no weight waits in `aeternus.workouts.weights` and is sent the same way. It shows on the card and on logged sets at once. Finish asks for signal while one is waiting, because the weight rule needs the server to hold it.
- Who was signed in at the last answer (`aeternus.auth.signedIn`), so the app opens with no signal. The first request with signal says whether the session still holds.

Sign-in, session and every other API request go to the network and are never cached. Logging out or a signed-out answer deletes the kept plan.

## Updates

A new version is downloaded in the background and takes effect the next time the app is closed and opened. The running app never has its files swapped.

Until then the previous client talks to the new server, so an API answer keeps every field the previous client reads.
A renamed or removed field reads as undefined there, as past workouts did with "undefined lb" when each set got its own weight.

## How to check it

Check against the seeded test database, never `nee3`.

1. `cp backend/.env.test.example backend/.env.test`, then `npm run build` from the root.
2. From `backend/`, run `USE_TEST_DB=true PORT=3001 node dist/index.js`. It serves `client/dist`.
3. Register a user at `http://localhost:3001/register`, add an exercise with no weight and a routine with it on the Workouts plan page.
4. Log in, open Workouts, press Start, then reload once so the worker controls the page.
5. Stop the server. Reload the workout page: it opens with the exercise cards.
6. Type a weight on the exercise and tap a set. The card shows the weight and the circle fills.
7. Start the server again and reload. The weight is on the exercise and the set is in `workout_sets` (`psql nee3_test`).

On an iPhone, open the deployed site in Safari, choose Share, Add to Home Screen, open it once with signal, then turn on airplane mode and open it from the home screen.
