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

- React + Vite; TypeScript migration is in progress
- React Router 7
- Firebase (Auth + Firestore)
- Tailwind CSS 3.4 (v4 would raise the minimum supported browser versions)
- Motion for React (`motion/react`)

TypeScript uses strict checking while existing JavaScript remains enabled for
the staged migration. Linting uses ESLint 9's flat configuration.
