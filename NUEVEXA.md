# Nuevexa changes to Documenso

This is Nuevexa's copy of [Documenso](https://github.com/documenso/documenso), served at sign.nuevexa.com.
The `nuevexa` branch tracks Documenso's `main` plus the changes below.

## Licence

Documenso is AGPL-3.0. People who use this changed version over the network (our signers) must be
offered its source. Decision (Josh, 5 Dec 2026): the repository can be private, and signers are offered
the source on request. The signing page shows a small "Licence & source" link
(`apps/remix/app/components/general/document-signing/licence-source-notice.tsx`), shown after the email
gate (bottom corner on desktop, below the document on mobile) and not affected by the team "hide Powered by" setting. It says the app is built on
Documenso under the AGPL-3.0 and that source is available on request at support@nuevexa.com.
A lawyer should confirm this on-request wording before production. Nothing in `packages/ee`
(Documenso's commercial licence) is changed or enabled here.

### Source requests

Anyone who used sign.nuevexa.com and emails support@nuevexa.com for the source gets, at no charge, a zip
of the exact commit running in production (Railway shows it on the deployment):

```bash
git archive --format=zip --prefix=nuevexa-sign/ -o nuevexa-sign-source.zip <deployed-commit>
```

Reply within a reasonable time and keep a note of the request. Do not add conditions (NDA, payment);
the AGPL does not allow them, and the recipient may share the code.

## Recipient email gate

Set `NEXT_PRIVATE_RECIPIENT_EMAIL_GATE=true` to turn it on.

When a recipient opens a signing link they must:

1. Type the email address the document was sent to. A different address is refused and logged.
2. Enter a 6-digit code emailed to that address (valid for 5 minutes).

A code is only accepted if one was emailed in the last 5 minutes and has not been used. Five wrong
codes for one emailed code means requesting a new one; ten wrong codes for a recipient in 24 hours
locks that link for 24 hours. These limits are counted from the audit log (no extra table).

Until then the signing page shows nothing about the document (including the expired and rejected pages), the document is not marked as viewed,
and the token-based file and signing APIs return 401. Passing the gate sets an HttpOnly cookie for
that recipient for 12 hours. A signed-in user whose email matches the recipient skips the gate.

Audit log events: `RECIPIENT_EMAIL_GATE_EMAIL_MISMATCH` (with the address typed),
`RECIPIENT_EMAIL_GATE_CODE_REQUESTED`, `RECIPIENT_EMAIL_GATE_CODE_FAILED`, `RECIPIENT_EMAIL_GATE_VERIFIED`.
Each records IP address and user agent.

Embedded signing links (`/embed/sign/...`, `/embed/v1/multisign`) need the gate too: unverified visitors
are sent to `/sign/:token` (multisign answers 401). Not covered: direct template links (`/d/...`, `/embed/direct/...`).
We don't use either.

Code: `packages/lib/server-only/recipient-email-gate/`, `apps/remix/server/api/recipient-email-gate/`,
`apps/remix/app/components/general/document-signing/recipient-email-gate.tsx`.

## Hosting: moving to Fly.io (in progress, Dec 2026)

Railway's October 2026 breach affected our workspace, so every secret stored there is treated as
stolen and is being replaced. Staging moves to Fly first, then production.

- `fly.staging.toml`: staging app `nuevexa-sign-staging` (gate on, sleeps when idle). Secrets are set
  with `fly secrets`, never in the file. It needs its own database, never production's.
- `.github/workflows/nuevexa-fly-staging.yml`: builds the image on the GitHub runner and deploys it on
  every push to `claude/quirky-pascal-qbvw8u`. It skips until the `FLY_API_TOKEN` repository secret exists.
- Staging (https://nuevexa-sign-staging.fly.dev): sign-up is off (`NEXT_PUBLIC_DISABLE_SIGNUP=true`); staff
  accounts exist. Correction (6 Dec): no document has been sent on staging yet, so the gate and automatic
  sealing are NOT yet tested end to end on Fly. Run one two-signer test there before relying on them.
- `fly.production.toml` + `.github/workflows/nuevexa-fly-production.yml`: production app `nuevexa-sign`
  (always one machine up, region `sin`), deployed on every push to `nuevexa` with the
  `FLY_API_TOKEN_PRODUCTION` secret. Its database is Fly Managed Postgres `nuevexa-sign-db-sin` (Developer plan).

### Incident: production database wiped during the move (6 Dec 2026)

During the move, the Fly app's `NEXT_PRIVATE_DATABASE_URL` had been overwritten with Railway's address. The
move script's "wipe the Fly database" step used that variable without checking the host, and ran
`DROP SCHEMA public CASCADE` on Railway's live database at 06:37:51 UTC. Railway had no backups.
All rows were rebuilt from Railway's PostgreSQL WAL (the dry-run copy had rewritten every table 25 minutes
earlier) and verified against pre-wipe counts (3 users, 8 documents, 15 recipients, 51 fields, 19 signatures,
481 audit entries, 9 PDFs). Not replayed: a few background-job and rate-limit updates made after 06:15.
A verified dump plus the raw WAL are kept in the staging cluster, schema `recovery_backup`.
Rules since: every destructive step checks the target hostname first and refuses on mismatch; never wipe by
variable name alone; verify every database secret by fingerprint before a move.

Also found: Railway never had a signing certificate, so 5 fully signed documents were never sealed and
stayed PENDING (seal job failed 121 times). Fly has a certificate; these still need a manual reseal.

## Updating from Documenso

```bash
git fetch upstream main
git checkout nuevexa
git merge upstream/main
```

Keep Nuevexa changes small and in their own files so these merges stay easy.

## Status and handover (5 Dec 2026)

This work has its own Claude project. Start here.

Open PRs into `nuevexa`, both tested locally only and waiting for Josh to review and merge:

- PR #1 `claude/recipient-email-gate`: the email + OTP gate above.
- PR #2 `claude/nuevexa-theme`: Nuevexa logo, colours (#5956D8 accent, `packages/ui/styles/nuevexa-theme.css`),
  DM Sans, "Nuevexa Sign" titles. Its "Source code" link was replaced by the "Licence & source" notice
  above, on `claude/quirky-pascal-qbvw8u` (the combined branch for staging).

Client-facing Documenso branding removed (staff screens left as upstream to keep merges easy): signing
page tab title, the "Check out Documenso" line on cancelled documents, the email footer ("sent using
Documenso" and Documenso's address) and email image alt text. Set `NEXT_PRIVATE_SMTP_FROM_NAME` and
`NEXT_PRIVATE_SIGNING_REASON` ("Signed by Nuevexa Sign") so sender names and signed PDFs don't say Documenso.
The only remaining mention signers see is the required AGPL line in "Licence & source".

Not yet checked: admin and settings screens, dark mode, and emails in real inboxes.

Current production (Railway workspace "Nuevexa", project `documenso`, separate from the website):

- `documenso-web` still builds from upstream `documenso/documenso` main. Domain sign.nuevexa.com.
- Postgres with no backups. The app connects through the public TCP proxy, not the private network.
- Email goes through Resend from no-reply@hello.nuevexa.com. Signups are limited to nuevexa.com.

Go-live steps. Each needs Josh's approval because it changes production:

1. Merge PR #1 and PR #2.
2. Create a staging service from `Nuevexa/documenso` branch `nuevexa`, with a copy of the env and
   `NEXT_PRIVATE_RECIPIENT_EMAIL_GATE=true`. Send a test document through the gate.
3. Repoint `documenso-web` to the fork and set the same env variable.
4. Separately: turn on Postgres backups, switch the database URLs to `railway.internal`, and close the public proxy.

Local dev: `npm run dx` (Postgres + mail sink), `npm run prisma:generate`, `npm run dev`. If the
page never hydrates after switching branches, restart the dev server.
