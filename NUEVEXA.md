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

Until then the signing page shows nothing about the document, the document is not marked as viewed,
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
