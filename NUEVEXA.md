# Nuevexa changes to Documenso

This is Nuevexa's copy of [Documenso](https://github.com/documenso/documenso), served at sign.nuevexa.com.
The `nuevexa` branch tracks Documenso's `main` plus the changes below.

## Licence

Documenso is AGPL-3.0. People who use this changed version over the network (our signers) must be
able to get its source, so this repository stays public (a "Source code" link in the app comes with the theme work). Nothing in
`packages/ee` (Documenso's commercial licence) is changed or enabled here.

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

Not covered: embedded signing and direct template links (`/d/...`). We don't use either.

Code: `packages/lib/server-only/recipient-email-gate/`, `apps/remix/server/api/recipient-email-gate/`,
`apps/remix/app/components/general/document-signing/recipient-email-gate.tsx`.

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
  DM Sans, "Nuevexa Sign" titles, and a "Source code" link in the Powered-by badge. Keep `hidePoweredBy`
  off so signers can reach the source (AGPL).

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
