## Agent skills

### Issue tracker

Issues and specs are tracked as local markdown files under `.scratch/`. See `docs/agents/issue-tracker.md`.

### Triage labels

Uses the five default canonical triage labels (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`). See `docs/agents/triage-labels.md`.

### Domain docs

Single-context layout (`GLOSSARY.md` and `docs/adr/` at the repo root). See `docs/agents/domain.md`.

## Communication

Explain plans, trade-offs, and options in plain Korean using `GLOSSARY.md` vocabulary. When a technical term is unavoidable, briefly explain it on first use.

## Sync & Verification

`personas/`, `presets/`, `skills/project-session/`, and `scripts/project-session-validator.mjs` are the source of truth mirrored to `~/.agents/`.

- After editing any of those files, run `npm run sync`.
- Before finishing any change, run `npm run check` (runs unit tests, validates personas/presets, and verifies repo ↔ `~/.agents/` hash parity).
- For review judgement criteria, see `CODING_STANDARDS.md`.

## Cross-thread handoff (Windows)

When writing a `$handoff` file for another T3 Code thread on Windows, save it under `%LOCALAPPDATA%\Temp` so the new thread can read it reliably (per-run `$env:TEMP` is isolated).
