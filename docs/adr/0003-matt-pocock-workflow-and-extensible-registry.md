[← README](../../README.md) · [ADR 목록](README.md) · [전체 명세](../spec.md)

# Matt Pocock 작업 순서 기반 프리셋 및 파일 기반 확장 구조

Status: accepted

팀 프리셋은 Matt Pocock의 공식 흐름(`grill-with-docs → to-spec → to-tickets → 티켓별 새 컨텍스트 implement/tdd → code-review → retro`)을 기본으로 따르며, 페르소나(`personas/*.md`)와 팀 프리셋(`presets/*.md`)을 공용(`~/.agents/`) + 프로젝트별(`.agents/`) 마크다운 파일로 분리해 커스텀 역할·스킬·팀을 코드 수정 없이 확장한다.

## Considered Options

- **고정 4역할 하드코딩**: 스킬 본문에 4개 역할과 순서를 고정해 두면 단순하지만, 디자이너·리서처 같은 커스텀 역할이나 프로젝트별 스킬 조합을 추가할 때마다 스킬 전체를 고쳐야 한다.
- **단일 개발자 스레드 연속 구현**: 개발자 역할 스레드 하나에서 여러 티켓을 이어서 구현하면 스레드 수는 줄지만, 이전 티켓 대화가 남아 컨텍스트가 오염되어 Matt Pocock의 컨텍스트 위생 규칙에 어긋난다.

## Consequences

- 각 페르소나 파일은 `skills:` 목록을 선언해 코디네이터가 역할 스레드 부트스트랩 시 필수 스킬을 주입할 수 있다.
- 개발자 단계는 티켓마다 새 컨텍스트(`freshContext: true` 또는 `worktree` 위임 작업)로 실행한다.
- 사용자가 선택한 프리셋·역할·스킬이 현재 작업 성격과 맞지 않을 때 코디네이터는 진행 전 주의 경고를 띄우고 대안을 제안한다.

---

[← 이전: ADR-0002](0002-file-based-session-handoff.md) · [ADR 목록](README.md)
