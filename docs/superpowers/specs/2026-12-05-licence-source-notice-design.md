# Licence & source notice on the signing page (Nuevexa)

Approved by Josh, 5 Dec 2026.

## Why

Nuevexa Sign runs a modified Documenso (AGPL-3.0). Signers use it over the network, so they must be
offered the source of the running version. Josh wants the repository private and the offer kept
low-key: source is provided on request by email rather than linked publicly.

## Approaches considered

1. Download link to a zip of the running version, served from sign.nuevexa.com after the gate.
   Closest to the AGPL wording ("access ... from a network server"), needs a build change.
2. **Chosen:** small "Licence & source" link opening a note that source is available on request at
   support@nuevexa.com. Lowest key; relies on an email request, so a lawyer should confirm it.
3. Generic "Contact us" mailto with no mention of source. Rejected: not an offer of source.

## Design

- Signing page, desktop and mobile: a small "Licence & source" link replaces the current
  "Built on Documenso · Source code" GitHub link, in the same corner position.
- Clicking it opens a small dialog: "Nuevexa Sign is built on Documenso, licensed under the GNU
  AGPL-3.0. The source code for this version is available on request: support@nuevexa.com" (mailto).
- Shown only after the recipient email gate is passed (the gate page replaces the signing page).
- Shown regardless of the team "hide Powered by" branding setting, so the licence notice cannot be
  switched off by accident.
- One new component in its own file, used in both places; the support email is one constant.
- NUEVEXA.md gains a "Source requests" note: reply with a zip of the deployed commit, and how to make it.

## Non-goals

No change to the gate. Embedded signing pages are untouched (not used).

## Left to Josh

- support@nuevexa.com must be a monitored inbox.
- Making the GitHub repository private (after staging works, and after giving Railway's GitHub
  connection access to private repositories).
- Legal check of the on-request wording before production.
