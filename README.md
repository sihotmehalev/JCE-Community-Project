# Talks from the Heart

A volunteer-based support platform built with React and Firebase.

This project was developed by students from Azrieli College of Engineering as part of a course requirement.

## Features

- User roles: Help Requesters, Volunteers, Managers
- Firebase Authentication
- Manual approval of volunteers
- Manual matching of help requests to volunteers
- Dashboards per user role

## Installation

1. Use the Node.js LTS version pinned in [`.nvmrc`](./.nvmrc) to match CI,
   then run `npm ci`. Node.js 22 is no longer supported by the Firebase SDK used here.
2. Copy `.env.template` to `.env.local` and fill in your Firebase web app configuration.
   Existing `.env` files and `REACT_APP_*` names still work. These values are
   included in the browser bundle; never put service-account credentials here.
3. Run `npm run dev` (or `npm start`) and open the local URL Vite prints,
   normally `http://localhost:5173`.

Run `npm test -- --run` for a single test run. `npm run typecheck` runs the
strict TypeScript check, and `npm run build` lints, typechecks, and creates
`build/` for Firebase Hosting. `npm run preview` serves that build locally.
None of these commands deploys anything.

## Local Firebase emulators and end-to-end tests

You can run the app without access to a real Firebase project. Auth and
Firestore emulators run in Docker, and the app talks to them in `emulators` mode.
Vite and Playwright run on the host; no local Java installation is needed.

1. Start the emulators with `npm run emulators` (needs Docker). The Emulator UI
   is at `http://127.0.0.1:4000`. Stop them with `npm run emulators:stop`.
2. Run `npm run dev:emulators` to use the app against them. It reads
   [`.env.emulators`](./.env.emulators), which holds demo values only.
   The emulators start empty.
3. Run `npx playwright install` once, then `npm run test:e2e` (or
   `npm run test:e2e:ui`). The tests need the emulators running, and they clear
   and seed the emulator data before each run. The fake Google sign-in popup
   loads its styles from unpkg.com, so it needs internet access.

Playwright runs the login, requester-registration, volunteer-dashboard, protected-route, profile,
home-page, events-page, about-page, admin-matching, admin-approval,
admin-match-supervision, and navigation scenarios
in Chromium, Firefox, and WebKit. It starts and stops its own Vite server on port 5199 and
pins demo Firebase settings, regardless of your normal environment settings.
It never deploys anything. The Docker emulators stay running until you stop them.

**E2E runs erase Auth and Firestore data in the local `demo-heartalks` project.**
Do not use that emulator project for local data you want to keep.

## Demo events

To try the events pages with data, run `npm run seed:demo-events`. It reads
`.env`, asks for the email and password of an account in that project (the
password is hidden), and adds 9 demo events with fixed `demo-event-*` IDs:

- upcoming events, including one with an image, one with a long description,
  one cancelled event, and one with no mail or phone;
- past and cancelled past events;
- different interest counts.

Dates are relative to today, so run the script again to move them forward. A
second run overwrites the same events. Remove them with
`npm run seed:demo-events -- --remove`. Set `SEED_EMAIL` and `SEED_PASSWORD` to
skip the prompts.

The script refuses to run unless the project ID ends in `-dev` or
`REACT_APP_USE_FIREBASE_EMULATORS=true`. A dev project is shared, so other
people will see the demo events until you remove them. For the emulators, run
`node --env-file=.env.emulators scripts/seedDemoEvents.mts` with a user created
in the Auth emulator. E2E runs erase that data.

Then open `/events`, `/events?eventId=demo-event-hike` (highlights one event),
or `/events?eventId=demo-event-deleted` (shows the deleted-event message).

### Maintenance scripts

The Node entry points under `scripts` use `.mts`. Run them directly with the
project's Node version; they are type-checked but never executed by the build.

- `node scripts/Testers/generate_test_users.mts` creates fixture users and requests.
- `node scripts/Testers/generateTestEvents.mts` adds ten events.
- `node scripts/Testers/delete_test_users.mts` **deletes** matching test Auth accounts,
  profiles, and associated requester requests.
- `node scripts/migrate_requester_approved_status.mts` **bulk updates** requester
  profiles, setting `approved` to the string `"true"`.

For these four Admin SDK commands, prefer the local emulators (`npm run emulators`).
Set **both** variables in PowerShell before running a command:

```powershell
$env:FIREBASE_AUTH_EMULATOR_HOST = "127.0.0.1:9099"
$env:FIRESTORE_EMULATOR_HOST = "127.0.0.1:8080"
```

For intentional non-emulator maintenance, unset both hosts and explicitly set
`GOOGLE_APPLICATION_CREDENTIALS` to a service-account JSON file **outside the
repository**. Verify the project before running: these commands write immediately.

Two older client testers retain their original lowercase Firestore collections;
use the E2E fixtures, not these testers, to exercise today's dashboard schema:

- `node --env-file=.env.emulators scripts/Testers/createTestMatch.mts <volunteer-uid>`
  uses the same sign-in and dev-project/emulator guard as `seed:demo-events`.
- With `npm run dev:emulators` running, sign in as a volunteer and run
  `await (await import("/scripts/Testers/createTestData.ts")).createTestData()`
  in that page's browser console. Importing the module alone performs no writes.

## Deployment

You can deploy the application to Firebase Hosting in one of two ways:

1. **Automatic (via GitHub Actions)**  
   The existing live workflow is unchanged in scope: it deploys only on a push
   to `master`. Development work belongs on branches based on `dev`.

   Same-repository pull requests use a separate Firebase Hosting preview on
   `talksfromtheheartbeta`. Configure the GitHub Actions repository variables
   `PREVIEW_FIREBASE_API_KEY`, `PREVIEW_FIREBASE_AUTH_DOMAIN` and
   `PREVIEW_FIREBASE_APP_ID` from that project's web app settings. Set
   `PREVIEW_FIREBASE_STORAGE_BUCKET` and `PREVIEW_FIREBASE_MESSAGING_SENDER_ID`
   to the corresponding beta values as applicable. Previews do not use live
   Firebase credentials or configure Groq or EmailJS.

2. **Manual (using a script)**  
   Run the provided batch script from your project root:

   ```powershell
   .\build-and-deploy.bat
   ```

## Tech Stack

- React + Vite with TypeScript
- React Router 7
- Firebase (Auth + Firestore)
- Tailwind CSS 3.4 (v4 would raise the minimum supported browser versions)
- Motion for React (`motion/react`)

The app, tests and maintenance modules are strictly type-checked; JavaScript
inputs are no longer enabled. ESLint's native `.mjs` configuration and the
standalone legacy HTML tester are not application modules.
