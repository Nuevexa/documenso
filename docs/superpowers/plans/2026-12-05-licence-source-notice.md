# Licence & Source Notice Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the GitHub "Source code" link on the signing page with a small "Licence & source" link that opens a note offering source on request at support@nuevexa.com.

**Architecture:** One new client component (trigger button + Radix dialog) in its own file, rendered by both signing page views (v1 and v2) and the v2 mobile widget, outside the `hidePoweredBy` condition. The support email is a constant in `packages/lib/constants/app.ts`, replacing `NUEVEXA_SOURCE_CODE_URL`.

**Tech Stack:** React Router (Remix) app, `@documenso/ui/primitives/dialog`, Lingui `<Trans>`.

**Spec:** `docs/superpowers/specs/2026-12-05-licence-source-notice-design.md`

## Global Constraints

- Link label: `Licence & source`.
- Dialog copy, exactly: "Nuevexa Sign is built on Documenso, licensed under the GNU AGPL-3.0." and "The source code for this version is available on request: support@nuevexa.com" (address is a `mailto:` link).
- Shown regardless of `hidePoweredBy`. Shown only on pages behind the recipient email gate (signing views).
- Do not touch `packages/ee` or embed components.

## Review Focus

- Normal (non-embed) signing page: `useEmbedSigningContext()` is null so `hidePoweredBy` defaults to `true`; the link must still render. (Found while planning: the current PR #2 link never shows there.)
- v1 documents (`internalVersion === 1`) use `document-signing-page-view-v1.tsx`; the link must appear there too.
- Mobile: the fixed desktop link is `lg:` only; the mobile widget must carry its own instance, and nothing may overlap the widget's sign button.
- Gate page must not show the link (it renders before the signing view).
- Dialog must be keyboard reachable (button, not a bare div) and close with Escape.

---

### Task 1: Notice component, constant, and placement

**Files:**
- Create: `apps/remix/app/components/general/document-signing/licence-source-notice.tsx`
- Modify: `packages/lib/constants/app.ts` (replace `NUEVEXA_SOURCE_CODE_URL` with `NUEVEXA_SOURCE_REQUEST_EMAIL = 'support@nuevexa.com'`)
- Modify: `apps/remix/app/components/general/document-signing/document-signing-page-view-v2.tsx`, `document-signing-mobile-widget.tsx`, `document-signing-page-view-v1.tsx`
- Modify: `NUEVEXA.md` (Licence section + "Source requests" note)

**Interfaces:**
- Produces: `export const LicenceSourceNotice = ({ className }: { className?: string }) => JSX.Element`; trigger is a `<button type="button">` labelled "Licence & source".

- [ ] **Step 1:** Implement `LicenceSourceNotice` with `Dialog`, `DialogTrigger`, `DialogContent`, `DialogHeader`, `DialogTitle` ("Licence & source"), copy from Global Constraints.
- [ ] **Step 2:** v2 view: replace the `hidePoweredBy` badge with `<LicenceSourceNotice className="fixed right-0 bottom-0 z-40 hidden rounded-tl ... lg:block" />` (same styling as today). Mobile widget: replace its badge with an inline instance (`mt-2 lg:hidden`). v1 view: add a fixed-corner instance.
- [ ] **Step 3:** Run `npm run typecheck -w @documenso/remix` → exit 0; `npx biome check` on changed files → no errors.
- [ ] **Step 4 (verification, no repo test: static UI, per AGENTS.md "no tests for trivial code"):** Against a local dev server with the gate on, Playwright script: gate page has no "Licence & source"; after passing the gate on a v2 and a v1 document, the link is visible (desktop 1280px and mobile 390px), clicking opens the dialog with the exact copy and a `mailto:support@nuevexa.com` link; Escape closes it.
- [ ] **Step 5:** Update NUEVEXA.md; commit with the spec and plan.
