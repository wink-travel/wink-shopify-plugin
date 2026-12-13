---
name: Task (agent-friendly)
about: A single, well-specified change that a human or an automation agent can pick up without guessing
title: "<type>(<scope>): <one-line summary>"
labels: []
---

<!--
One concern per issue. Epics and audits get declined by automation.
Add the `agent-ready` label only once every section below is filled in, and never together with `Needs triage`.
This repo's constraints are listed below; an agent will follow them, so please read them too.
-->

**Where:** File path(s) or module, e.g. `src/...`

**Problem / goal:**
What is wrong, missing or wanted, and why. Quote the current text, error or behaviour.

**Change wanted:**
The specific outcome. If there are two reasonable interpretations, say which one you mean.

**Source of truth:**
The README, the Wink web components docs and Shopify app documentation.
<!-- Required for anything about product behaviour, pricing, availability, legal terms or API contracts. Link the spec, schema, doc or file. -->

**Done when:**
- [ ] <specific, checkable outcome>
- [ ] No unrelated files changed

**Stack:** Shopify App (TypeScript, `app/` plus theme `extensions/`, `shopify.app.toml`): App Embed Block and theme blocks for Wink web components.

**Verify with:**
- The tests described in the README ("Running tests")

**Constraints for this repository:**
- Theme blocks run in merchants' storefronts: no new global CSS/JS side effects.
- Do not change `shopify.app.toml` scopes or deploy the app without an explicit instruction.
- Never commit credentials, API keys, client secrets, tokens or `.env` files.

**Out of scope:** hosting, deploy, CI and release configuration, and anything the constraints above rule out.
