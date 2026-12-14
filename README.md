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

## Testing pages during migration

Each page we refactor gets unit/component tests and emulator-backed E2E tests.
Run `npm test -- --run` for Vitest, or `npm run test:e2e` after starting Docker
emulators for the browser suite. To focus on a page:

```sh
npm test -- --run src/components/auth/login
npm run test:e2e -- e2e/login.spec.ts
npm test -- --run src/components/auth/requester-registration
npm run test:e2e -- e2e/requester-registration.spec.ts
npm test -- --run src/guards src/hooks src/context
npm run test:e2e -- e2e/protected-routes.spec.ts
npm test -- --run src/components/profile
npm run test:e2e -- e2e/profile.spec.ts
npm test -- --run src/components/home src/components/events src/hooks/useNavigationAlert.test.ts
npm run test:e2e -- e2e/home.spec.ts
npm test -- --run src/components/events/page src/components/events/eventsApi.test.ts
npm run test:e2e -- e2e/events.spec.ts
npm test -- --run src/components/layout
npm run test:e2e -- e2e/navigation.spec.ts
npm test -- --run src/components/about
npm run test:e2e -- e2e/about.spec.ts
npm test -- --run src/components/admin/dashboard
npm run test:e2e -- e2e/admin-dashboard.spec.ts
npm run test:e2e -- e2e/admin-approvals.spec.ts
npm run test:e2e -- e2e/admin-match-supervision.spec.ts
npm test -- --run src/components/dashboards
npm run test:e2e -- volunteer-dashboard.spec.ts
```

The [login page](./src/components/auth/login/LoginPage.tsx) composes small
components; [useLogin](./src/components/auth/login/useLogin.ts) owns authentication,
loading, alerts, and navigation. Form inputs are uncontrolled, so typing causes
no React renders. Password visibility is local to the password field, while
stable hook callbacks and memoized children isolate unrelated state changes.
Unit tests cover these interactions, render isolation, role lookup, and errors.
E2E tests use real emulator Auth/Firestore calls, including the fake Google popup,
dashboard redirects for every role, pending/missing profiles, password reset,
and retrying after a failed login.

The [requester registration page](./src/pages/RequesterRegistrationPage.tsx)
composes focused form sections; [useRequesterRegistration](./src/components/auth/requester-registration/useRequesterRegistration.ts)
owns config loading, validation, account creation, and Firestore writes.
[OnBehalfOfFields](./src/components/auth/requester-registration/OnBehalfOfFields.tsx)
owns the fields for applying on someone else's behalf. Gender, marital status,
and preferred times use [OtherOptionSelect](./src/components/auth/requester-registration/OtherOptionSelect.tsx)
to show a detail input when "Other" is selected. Typing does not re-render the whole page. Its tests cover
form validation, conditional/custom fields, account cleanup on write failure,
and saving the profile, request, and requester counter to the emulators.

[App.tsx](./src/App.tsx) only wraps the router, auth provider, and layout.
[ScrollToTop](./src/components/layout/ScrollToTop.tsx) scrolls to the top
whenever the path changes, including Back and Forward; a change to the query
string only (such as `/events?eventId=...`) keeps the position. The
route table lives in [routes.tsx](./src/routes.tsx): `renderRoutes` turns nested
`RouteConfig` objects into `<Route>` elements, and paths come from
[`ROUTES_STORE`](./src/consts/routes.const.ts). [AuthProvider](./src/context/auth/AuthProvider.tsx)
subscribes to Firebase Auth once and looks up the role once per sign-in; read it
with [useAuth](./src/hooks/useAuth.ts). Protected pages sit under the pathless
[AuthGuard](./src/guards/AuthGuard.tsx) layout route, which redirects signed-out
users to login without adding a history entry and keeps one idle-logout timer
running across protected pages. Each dashboard is also nested under a
[RoleGuard](./src/guards/RoleGuard.tsx); `/profile` allows every role.
[useIdleLogout](./src/hooks/useIdleLogout.ts) warns 10 seconds before signing
out after 30 idle minutes. User activity only stores a timestamp, so it does not
re-render the page. The E2E tests use Playwright's fake clock for the idle timeout.

The [profile page](./src/pages/ProfilePage.tsx) gets the role from `useAuth`.
[useProfile](./src/components/profile/useProfile.ts) loads the profile and the
admin form config in parallel, and owns edit mode, saving, and messages.
[profileFields.ts](./src/components/profile/profileFields.ts) defines each
field and which section it belongs to; admin custom fields and other stored keys
appear under "מידע נוסף", while system and consent fields stay hidden. Edit
inputs are uncontrolled, so typing causes no React renders. On save the hook
reads the form, validates the phone number, and writes only the fields that
changed, so it never overwrites newer values such as admin updates. Stored
"Other" answers stay selected while editing. Its E2E tests seed their own
requester or volunteer, so the three browsers can edit profiles in parallel.

The [home page](./src/pages/HomePage.tsx) has no state of its own. Its sections
live in [`src/components/home`](./src/components/home), with their text in
[homeContent.ts](./src/components/home/homeContent.ts), and its buttons are real
links ([ButtonLink](./src/components/ui/ButtonLink.tsx)). [MotionProvider](./src/components/ui/MotionProvider.tsx)
loads the animation code lazily and respects the OS "reduce motion" setting.
A page can show a one-off message on arrival with
`navigate(path, { state: { message, type } })`; [NavigationAlert](./src/components/ui/NavigationAlert.tsx)
reads it through [useNavigationAlert](./src/hooks/useNavigationAlert.ts), and
dismissing it removes the state from the history entry, so it does not come back
on refresh or Back. Only the alert re-renders when it closes.

The [event slider](./src/components/events/EventSlider.tsx) (home page and
requester/volunteer dashboards) and the [events page](./src/pages/EventsPage.tsx)
share [EventCard](./src/components/events/EventCard.tsx). Dates, statuses, and
fallback texts are in Hebrew ([eventFormat.ts](./src/components/events/eventFormat.ts)).
The slider shows a spinner while loading; previous and next slides can be chosen
by click or keyboard, and moving only re-renders the slides whose position changed.
The E2E global setup seeds fixed events ([testEvents.ts](./e2e/support/testEvents.ts)),
including a past event that must not appear in the slider.

The [about page](./src/pages/AboutPage.tsx) is static: its project overview,
participation links, and contact details are separate components in
[`src/components/about`](./src/components/about), with Hebrew copy in
[aboutContent.ts](./src/components/about/aboutContent.ts). It has no state,
effects, or custom hook. The existing external form links still open in new tabs,
and the page uses the global scroll-to-top behavior. Unit tests cover content
and link attributes; E2E tests cover guest access, desktop/mobile overflow,
refreshing, and opening both forms without contacting the external sites.

The [events page](./src/pages/EventsPage.tsx) has no state of its own; its parts
live in [`src/components/events/page`](./src/components/events/page).
[useEventsFeed](./src/components/events/page/useEventsFeed.ts) listens to the
`Events` collection and splits it into upcoming and past events. Unchanged events
keep the same objects between updates, so when someone marks interest only that
card re-renders. Each interest button keeps its own saving and error state and
shows an alert if saving fails. Guests see a disabled button with a link to sign
in, and past or cancelled events only show the count. Notification links open
`/events?eventId=...`: [useEventHighlight](./src/components/events/page/useEventHighlight.ts)
scrolls to that event, highlights it for 3 seconds and then removes the parameter
from the URL. A link to a deleted event shows a message instead. The E2E tests
toggle interest only on the first seeded event, so the other seeded counts stay
fixed while the three browsers run in parallel.

Cards in each events-page section share an equal height, including across rows
and on mobile, without truncating descriptions. Card and interest rows align
separately so cancelled events and missing contact details do not change card
height. The shared card keeps its original sizing in the home/dashboard slider.

### Admin dashboard migration (stage 1)

[AdminDashboardPage.tsx](./src/pages/AdminDashboardPage.tsx) now owns only tab
selection and the loading/error/retry UI. Its typed components and hooks live in
[`src/components/admin/dashboard`](./src/components/admin/dashboard).
[useAdminDashboardData](./src/components/admin/dashboard/useAdminDashboardData.ts)
waits for all six live sources, handles listener errors, and joins requests and
matches to the already-loaded people instead of fetching each profile again.
The unused last-chat-message reads have been removed.

Manual matching has separate candidate pickers and detail panels. Each picker
owns its search/filter state; typing does not re-render the other picker or the
details. Filters and selections survive tab changes. Age ranges (including
`51+`) and the volunteer age/marital-status controls are applied consistently.
Saving disables repeat submissions, keeps selections on failure, and clears them
only after success. The existing batch writes, notifications, emails, and
human confirmation after AI selection are preserved.

### Admin dashboard migration (stage 2): approvals

Volunteer approvals and match approvals are now separate typed tabs with local
pagination and action state. Their Firestore writes and notification/email side
effects are in `adminApprovalApi.ts`; other legacy tabs continue to use its
volunteer-approval operation for re-approval from the users table.

### Admin dashboard migration (stage 3): match supervision

[MatchSupervisionTab.tsx](./src/components/admin/dashboard/MatchSupervisionTab.tsx)
and [useMatchSupervision.ts](./src/components/admin/dashboard/useMatchSupervision.ts)
now own match searching, sorting, pagination, session subscriptions, summaries,
and the cancellation dialog/action. Cancelling removes the active match,
requeues its request, and clears both participants' active-match references.
The cancellation confirmation prevents repeat submissions and reports failures.

Unit tests cover eligibility, filtering, render isolation, retrying a failed
match, subscription lifecycle/errors, approvals, and match-supervision state.
E2E tests create isolated emulator profiles, verify new/reused requests,
approvals and declines, match-session review and cancellation, and both sides
of a match, and exercise tab navigation. EmailJS calls are intercepted, with
dummy keys pinned by Playwright; the tests do not send real email.

### Admin dashboard migration (stage 4): user management and chat

[UserManagementTab.tsx](./src/components/admin/dashboard/UserManagementTab.tsx)
owns user search, filters, sorting, pagination, re-approval, deletion, and the
admin chat panel. [useAdminUserList](./src/components/admin/dashboard/useAdminUserList.ts)
owns the list state and unread-message subscriptions, which are passed into the
chat buttons to avoid duplicate listeners. [useAdminChat](./src/components/admin/dashboard/useAdminChat.ts)
owns message loading, read receipts, and sending. Deletion writes live in
[adminUserApi.ts](./src/components/admin/dashboard/adminUserApi.ts); user and
chat workflows have focused unit and emulator E2E coverage.

### Admin dashboard migration (stage 5): form customization

[FormCustomizationTab.tsx](./src/components/admin/dashboard/FormCustomizationTab.tsx)
now owns the requester and volunteer form settings UI.
[useFormCustomization](./src/components/admin/dashboard/useFormCustomization.ts)
owns custom-field editing, deletion, and save feedback, with Firestore writes in
[adminFormConfigApi.ts](./src/components/admin/dashboard/adminFormConfigApi.ts).
The custom-field editor is now typed in
[CustomFieldEditor.tsx](./src/components/admin/CustomFieldEditor.tsx).
`LegacyAdminTabs` has been removed; event creation, event listing, and analytics
are rendered directly by the dashboard. Analytics remains a later migration
target.
The existing dashboard E2E test covers navigation to the form, event, and
analytics tabs.

Run `npm test -- --run src/components/admin/dashboard/FormCustomizationTab.test.tsx`
for the form-customization component tests.

### Admin dashboard migration (stage 6): event creation

[AdminAddEvent.tsx](./src/components/admin/event-management/AdminAddEvent.tsx)
now owns the typed event-creation form, with validation and UI state in
[useAdminEventCreation.ts](./src/components/admin/event-management/useAdminEventCreation.ts).
[adminEventApi.ts](./src/components/admin/event-management/adminEventApi.ts)
creates the event and its notifications; the emulator E2E test verifies both
the stored event and notification links, then removes its test data.
Analytics remains a later migration target.

Run `npm test -- --run src/components/admin/event-management/AdminAddEvent.test.tsx`
for the event-creation component tests.

### Admin dashboard migration (stage 7): event listing

[AdminEventList.tsx](./src/components/admin/event-management/AdminEventList.tsx)
now owns the typed event table and its search, filter, sort, edit, and delete
controls. [useAdminEventList.ts](./src/components/admin/event-management/useAdminEventList.ts)
owns list and edit state, while
[adminEventListApi.ts](./src/components/admin/event-management/adminEventListApi.ts)
handles Firestore subscriptions and mutations. Event notifications are shared
with event creation through
[adminEventNotifications.ts](./src/components/admin/event-management/adminEventNotifications.ts).
Unit and emulator E2E tests cover list utilities, event updates, timestamp
preservation, notifications, and deletion.

Run `npm test -- --run src/components/admin/event-management src/components/admin/dashboard`
for the event-management and dashboard unit tests.

### Admin dashboard migration (stage 8): analytics

The analytics tab is now typed and split between
[UnifiedAnalyticsBarChart.tsx](./src/components/analytics/UnifiedAnalyticsBarChart.tsx),
[useAnalyticsData.ts](./src/components/analytics/useAnalyticsData.ts), and
[analyticsUtils.ts](./src/components/analytics/analyticsUtils.ts). Firestore
collections load in parallel; aggregation, date formatting, and date parsing
are tested separately. The chart preserves its existing data/time options and
provides an explicit retry state when loading fails. The dashboard E2E test
checks that analytics navigation and its initial controls are available.

Run `npm test -- --run src/components/analytics` for analytics utility tests.

### Admin dashboard migration (stage 9): AI matching suggestions

[AISuggestionModal.tsx](./src/components/modals/AISuggestionModal.tsx) now
renders the typed recommendations UI, using the typed shared
[Modal.tsx](./src/components/modals/Modal.tsx). Request state and Groq calls live in
[useAISuggestions.ts](./src/components/modals/useAISuggestions.ts). Parsing and
error-message mapping live in
[aiSuggestionUtils.ts](./src/components/modals/aiSuggestionUtils.ts). Unit tests
cover recommendation ranking, duplicate and invalid volunteer indexes,
availability errors, retry, and volunteer selection. The E2E test intercepts
Groq requests and confirms selecting a recommendation does not create a match.

Run `npm test -- --run src/components/modals` for AI modal unit tests.

### Requester dashboard migration (stage 10): life advice

[LifeAdvice.tsx](./src/components/dashboards/LifeAdvice.tsx) now owns the typed
advice interface, with conversation and request state in
[useLifeAdvice.ts](./src/components/dashboards/useLifeAdvice.ts). Prompt
construction and AI error-message handling live in
[lifeAdviceUtils.ts](./src/components/dashboards/lifeAdviceUtils.ts); prompt
tests verify custom labels and that account identifiers are excluded. The
requester E2E test mocks Groq and covers a template question and follow-up.

Run `npm test -- --run src/components/dashboards/LifeAdvice` for life-advice
component and prompt tests.

### Requester dashboard migration (stage 11): dashboard and match views

[RequesterDashboard.tsx](./src/components/dashboards/RequesterDashboard.tsx)
now owns the typed dashboard layout, with Firebase state and actions in
[useRequesterDashboard.ts](./src/components/dashboards/useRequesterDashboard.ts).
Volunteer, approval, match, session, and empty-state views are separated into
focused components. Requester data access and compatibility/shared-field
formatting have typed helpers and unit tests. E2E coverage verifies requesting
and cancelling a volunteer; existing requester dashboard and event flows also
remain covered.

Run `npm test -- --run src/components/dashboards` for dashboard unit tests and
`npm run test:e2e -- home.spec.ts events.spec.ts` for requester and event E2E
coverage.

### Shared UI migration (stage 12): CustomAlert

[CustomAlert.tsx](./src/components/ui/CustomAlert.tsx) now has typed alert
variants and positions, with component tests for its message, styles, placement,
and dismiss action. The existing login E2E tests verify alert display and
dismissal across Chromium, Firefox, and WebKit.

Run `npm test -- --run src/components/ui/CustomAlert.test.tsx` for component
tests and `npm run test:e2e -- e2e/login.spec.ts` for cross-browser alert
coverage.

### Shared UI migration (stage 13): chat components

[ChatPanel.tsx](./src/components/ui/ChatPanel.tsx) and
[ChatButton.tsx](./src/components/ui/ChatButton.tsx) now have typed props and
focused component tests. ChatButton's per-render and per-snapshot debug logs
were removed. The emulator-backed chat E2E verifies unread-message display,
opening the panel, and sending a reply in Chromium, Firefox, and WebKit.

Run `npm test -- --run src/components/ui/ChatPanel.test.tsx src/components/ui/ChatButton.test.tsx`
for component tests and `npm run test:e2e -- e2e/chat.spec.ts` for cross-browser
chat coverage.

### Shared UI migration (stage 14): AdminChatButton

[AdminChatButton.tsx](./src/components/ui/AdminChatButton.tsx) now has typed
props and tests for controlled and Firestore-backed unread counts, disabled
interaction, and subscription cleanup. The admin-users E2E covers opening and
replying to a user chat across Chromium, Firefox, and WebKit.

Run `npm test -- --run src/components/ui/AdminChatButton.test.tsx` for component
tests and `npm run test:e2e -- e2e/admin-users.spec.ts -g "admin filters users, re-approves, chats, and deletes a user"`
for cross-browser integration coverage.

### Shared UI migration (stage 15): confirmation modals

[DeleteUserModal.tsx](./src/components/ui/DeleteUserModal.tsx) and
[CancelMatchModal.tsx](./src/components/ui/CancelMatchModal.tsx) now have typed
props and component tests for confirmation, loading/disabled states, overlay
dismissal, user and match details, and date formatting. Existing admin E2E
flows cover deleting a user and cancelling a match in Chromium, Firefox, and
WebKit.

Run `npm test -- --run src/components/ui/DeleteUserModal.test.tsx src/components/ui/CancelMatchModal.test.tsx`
for component tests and the `admin-users` and `admin-match-supervision` specs
for cross-browser integration coverage.

### Shared UI migration (stage 16): HoverCard

[HoverCard.tsx](./src/components/ui/HoverCard.tsx) now has typed user and
custom-field props, safe formatting for dynamic field values, and unit coverage
for portal visibility, value formatting, and viewport repositioning. An
emulator-backed admin E2E verifies hover details and custom fields in
Chromium, Firefox, and WebKit.

Run `npm test -- --run src/components/ui/HoverCard.test.tsx` for component tests
and `npm run test:e2e -- e2e/hover-card.spec.ts` for cross-browser integration
coverage.

### Shared UI migration (stage 17): Dropdown

[Dropdown.tsx](./src/components/ui/Dropdown.tsx) now has typed trigger, tab,
and child props, with tests for active styling, item selection, closing, and
outside clicks. The admin-dashboard navigation E2E covers grouped dropdown
navigation in Chromium, Firefox, and WebKit.

Run `npm test -- --run src/components/ui/Dropdown.test.tsx` for component tests
and `npm run test:e2e -- e2e/admin-dashboard.spec.ts -g "matching filters and selections survive tab changes while other admin tabs remain accessible"`
for cross-browser integration coverage.

### Shared UI migration (stage 18): FlyingHearts

[FlyingHearts.tsx](./src/components/ui/FlyingHearts.tsx) now has typed heart
state and cleans up its interval and pending timeouts on unmount. Unit coverage
checks the generated animation values and cleanup; a cross-browser home E2E
checks that hearts appear without intercepting page interaction.

Run `npm test -- --run src/components/ui/FlyingHearts.test.tsx` for component
tests and `npm run test:e2e -- e2e/flying-hearts.spec.ts` for cross-browser
integration coverage.

### Emergency support migration (stage 19)

The six components in [EmergencyButton](./src/components/EmergencyButton) now
use TypeScript. Breathing phase state and timer logic live in
[useBreathingTimer.ts](./src/components/EmergencyButton/useBreathingTimer.ts);
the redundant phase-dependent count expression was simplified. Unit coverage
checks the tab sections, contacts, journal, dialog interactions, and timer
cleanup. The requester-dashboard E2E exercises all three sections in
Chromium, Firefox, and WebKit.

Run `npm test -- --run src/components/EmergencyButton` for component tests and
`npm run test:e2e -- e2e/emergency-button.spec.ts` for cross-browser coverage.

### Shared layout migration (stage 20)

`Layout` and `RegisterLayout` now use TypeScript. Unit tests cover the
dashboard-only event slider and registration form submission/loading states.
The requester-registration E2E also verifies the shared navigation and footer
in Chromium, Firefox, and WebKit.

Run `npm test -- --run src/components/layout/Layout.test.tsx src/components/layout/RegisterLayout.test.tsx`
for layout unit tests and `npm run test:e2e -- e2e/requester-registration.spec.ts`
for cross-browser integration coverage.

### Navigation migration (stage 21)

`Navbar` now uses TypeScript for its authenticated user, role, notification,
and subscription state. Dashboard routing uses the shared `DASHBOARD_PATHS`
map. Unit coverage checks registration-menu navigation and outside-click
dismissal, role lookup/logout, and notification subscription, read, and clear
behavior. The E2E verifies the public registration menu in Chromium, Firefox,
and WebKit.

Run `npm test -- --run src/components/layout/Navbar.test.tsx src/components/layout/navbar`
for unit tests and `npm run test:e2e -- e2e/navbar.spec.ts` for cross-browser
coverage.

### Volunteer registration migration (stage 22)

`RegisterVolunteerPage` now uses TypeScript, with form/auth/Firestore logic in
`useVolunteerRegistration` and the form split into focused field components.
Volunteer and requester forms share admin custom-field normalization. Unit
tests cover field parsing, validation, profile construction, and registration;
the emulator-backed E2E verifies profile persistence and sign-out in all three
browsers.

Run `npm test -- --run src/components/auth/requester-registration src/components/auth/volunteer-registration`
for registration unit tests and
`npm run test:e2e -- e2e/requester-registration.spec.ts e2e/volunteer-registration.spec.ts`
for cross-browser integration coverage.

### Volunteer dashboard migration (stage 23a): data foundation

The dashboard's profile, request, match, session, and message contracts are
typed in `volunteerDashboardTypes.ts`. Requester lookups, shared-form config,
and notification writes are isolated in `volunteerDashboardApi.ts`; pure list,
session-grouping, calendar-link, and display helpers live in
`volunteerDashboardUtils.ts`. Overdue unfinished sessions now receive the
intended completion styling. The JSX dashboard remains in place for the later
hook and component migration stages.

Run `npm test -- --run src/components/dashboards/volunteerDashboardApi.test.ts src/components/dashboards/volunteerDashboardUtils.test.ts`
for the data-foundation unit tests.

### Volunteer dashboard migration (stage 23b): dashboard state and auth

[useVolunteerDashboard.ts](./src/components/dashboards/useVolunteerDashboard.ts)
now owns the shared-auth state, volunteer profile and request/match listeners,
availability and preference toggles, and request actions. It uses `useAuth`
instead of creating another Firebase auth subscription; the existing route
guards handle login redirection. Chat UI logic remains in the JSX component
for a later sub-stage; match and session UI are documented in stage 23d.

Run `npm test -- --run src/components/dashboards/useVolunteerDashboard.test.tsx`
for hook coverage.

### Volunteer dashboard migration (stage 23c): request cards and tabs

Volunteer request cards, request-list content, and dashboard tab navigation
now live in typed TSX components. They preserve the direct-request, open-pool,
admin-approval, and active-match tabs, including the preference-dependent
visibility and each request action. Focused component tests cover shared
requester fields, action dispatch, tab counts/visibility, and empty states.

Run `npm test -- --run src/components/dashboards/VolunteerRequestCard.test.tsx src/components/dashboards/VolunteerRequestSections.test.tsx src/components/dashboards/VolunteerDashboardTabs.test.tsx`
for stage 23c tests.

### Volunteer dashboard migration (stage 23d): match cards and sessions

Active match cards, session lists, scheduling, and completion forms now live in
typed TSX components. Session scheduling and completion writes use the
dashboard API/hook, while preserving requester notifications, match session
counts, calendar links, and session status grouping.

Run `npm test -- --run src/components/dashboards/VolunteerMatchCard.test.tsx src/components/dashboards/VolunteerSessionModal.test.tsx src/components/dashboards/VolunteerSessionScheduler.test.tsx src/components/dashboards/VolunteerSessionCompletionModal.test.tsx src/components/dashboards/volunteerDashboardApi.test.ts src/components/dashboards/useVolunteerDashboard.test.tsx`
for stage 23d tests.

### Volunteer dashboard migration (stage 23e): chat wiring

Match and admin chat state, Firestore reads/writes, unread-message updates, and
message notifications now live in the typed `useVolunteerChat.ts` hook. The
dashboard continues using the shared `ChatPanel` and `ChatButton` components.

Run `npm test -- --run src/components/dashboards/useVolunteerChat.test.tsx`
for stage 23e tests.

### Volunteer dashboard migration (stage 23f): typed page and E2E

[VolunteerDashboard.tsx](./src/components/dashboards/VolunteerDashboard.tsx)
composes the typed hooks and panels. The [dashboard spec](./e2e/volunteer-dashboard.spec.ts)
checks that volunteer preferences and a scheduled session survive a reload, using
separate emulator accounts per test in Chromium, Firefox, and WebKit.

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
