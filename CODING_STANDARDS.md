# Coding Standards

Judgement-call standards enforced during `code-review`. Mechanical checks (unit tests, frontmatter schema validation, repo ↔ `~/.agents/` sync parity) are enforced by `npm run check` and do not need manual review.

## 1. Glossary Consistency

All user-facing docs, personas, presets, and `SKILL.md` use the canonical terms defined in `GLOSSARY.md` (`프로젝트 세션`, `페르소나`, `코디네이터`, `역할 스레드`, `위임 작업`, `팀 프리셋`, `세션 기록서`, `확인 지점`) and avoid the listed `_Avoid_` synonyms.

## 2. Preset Approval Gates

Every team preset that modifies code places an explicit `확인 지점` (Approval Gate) between diagnosis/planning and code modification, and a second `확인 지점` before final session closeout.

## 3. Context Hygiene in Presets

Presets keep ideation through ticket splitting (`grill-with-docs → to-spec → to-tickets`) in one continuous context, and isolate implementation tickets into fresh contexts (`freshContext` or `worktree` delegated tasks).

## 4. Skill Authoring (`writing-for-agents`)

Keep `SKILL.md` focused on ordered steps, guardrails, and completion criteria. Push reference tables, schemas, and warning catalogs into `references/` behind clear pointers. Prefer positive target phrasing over lists of prohibitions.
