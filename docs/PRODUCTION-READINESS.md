# Production Readiness

Updated: 2026-08-04

## Current status

StudyFlow is suitable for internal beta testing and controlled web previews. It is not yet approved for public production release.

## Start here

The first release-blocking work is cloud security and owner access:

1. Apply the migration `supabase/migrations/20260804090000_harden_cloud_access.sql`.
2. Create the first owner account through Supabase Auth.
3. Insert that account's UUID into `public.admin_users` using the SQL comment in the migration.
4. Verify that an ordinary signed-in user can only read and write their own progress.
5. Verify that only the owner account can publish app configuration, questions, feedback, and presence data.

## Before public release

- Complete Supabase connectivity and migration verification in the deployed environment.
- Finish owner/admin authentication and recovery procedures.
- Add automated tests for repository sync, exam sessions, results, and route smoke checks.
- Complete responsive QA at small phone, large phone, tablet, laptop, and desktop widths.
- Verify native notification permissions and scheduled reminders on real Android and iOS devices.
- Add billing and entitlement enforcement if premium features will be sold.
- Replace remaining warnings and complete the TypeScript check in CI.
- Run a production build from a clean install and verify the deployed artifact.

## Verified locally

- `expo export --platform web` completes successfully.
- Main web routes return HTTP 200 from the local Expo server.
- `npm.cmd run verify:web` builds `dist`, serves the static artifact, and passes all route smoke checks.
- ESLint completes with zero errors; existing warnings remain.
