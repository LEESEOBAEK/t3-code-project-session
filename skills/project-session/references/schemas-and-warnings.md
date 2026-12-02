# 스키마, 부트스트랩 양식 및 주의 경고 기준

`$project-session` 코디네이터가 커스텀 페르소나·팀 프리셋을 생성하거나 역할 스레드에 지시를 주입할 때 참조하는 문서다.

## 1. 페르소나 마크다운 스키마

저장 경로 (3단계 우선순위): 번들 기본값 `skills/project-session/personas/<name>.md` → 전역 `~/.agents/personas/<name>.md` → 프로젝트 로컬 `.agents/personas/<name>.md` (뒤 계층 우선).

```markdown
---
name: ui-designer
title: UI 디자이너
mode: role-thread        # role-thread | delegated-task | hybrid
provider:                # 선택 (비우면 현재 환경 기본값 상속)
model:                   # 선택 (비우면 현재 환경 기본값 상속)
skills:
  - frontend-design
  - accessible-animation
---

## 역할
이 페르소나가 맡는 책임 한두 문장.

## 해야 할 일
- 구체적이고 확인 가능한 행동 목록.

## 하지 말아야 할 일
- 핵심 가드레일과 대신 취할 올바른 행동.

## 결과물 규칙
- 저장 경로: `.scratch/<세션-이름>/artifacts/<파일명>.md`
- 완료 조건: 통과 여부를 판별할 수 있는 기준.
```

## 2. 팀 프리셋 마크다운 스키마

저장 경로 (3단계 우선순위): 번들 기본값 `skills/project-session/presets/<name>.md` → 전역 `~/.agents/presets/<name>.md` → 프로젝트 로컬 `.agents/presets/<name>.md` (뒤 계층 우선).

```markdown
---
name: ui-feature
title: UI 기능 설계 및 구현
fit_for:
  - ui-feature
  - design-update
avoid_when:
  - backend-only
  - trivial-fix
steps:
  - persona: planner
    skills: [grill-with-docs, to-spec, to-tickets]
    context: continuous
    gate_after: approval-before-code
  - persona: ui-designer
    skills: [frontend-design]
    context: continuous
  - persona: builder
    skills: [implement, tdd]
    context: fresh-per-ticket
    isolation: worktree-when-parallel
  - persona: reviewer
    skills: [code-review]
    context: fresh
    max_reject_loops: 2
    gate_after: approval-before-finish
  - persona: coordinator
    skills: [retro]
    context: coordinator
---

## 흐름 요약
단계별 진행 설명.
```

## 3. 역할 스레드 / 위임 작업 부트스트랩 양식

코디네이터가 `t3_thread_send` 또는 `delegate_task`로 보낼 때 아래 항목을 채워 전달한다.

```markdown
[역할 배정: <페르소나 title> (<name>)]

- 프로젝트 세션: <세션-이름>
- 세션 기록서: .scratch/<세션-이름>/session.md
- 참조 산출물 경로: <이전 단계 파일 경로 목록>
- 이전 단계 요약: <3~5줄 핵심 결론>
- 적용할 스킬: <step.skills + persona.skills>
- 이번 단계 지시: <구체적 목표 및 티켓 번호>
- 결과물 저장 경로: <정해진 산출물 파일 경로>

[페르소나 규칙]
<페르소나 마크다운 본문 요약>
```

## 4. 상황 부적합 주의 경고 코드표

| 코드 | 발생 조건 | 권장 대안 |
| --- | --- | --- |
| `PRESET_TASK_MISMATCH` | 작업 성격이 프리셋의 `avoid_when`에 해당하거나 새 기능인데 명세 없이 바로 구현 시도 | `fit_for`가 일치하는 프리셋으로 전환 또는 기획 단계 먼저 진행 |
| `PARALLEL_WRITE_CONFLICT` | 같은 작업 폴더에서 2개 이상 코드 수정 작업을 격리 없이 동시 실행 | `delegate_task(isolation: "worktree")`로 격리하거나 순차 실행 |
| `CONTEXT_HYGIENE_MULTI_TICKET` | 다중 티켓을 하나의 개발자 스레드에 누적 실행 시도 | 티켓마다 `freshContext: true` 또는 `worktree` 위임 작업 사용 |
| `CONTEXT_HYGIENE_SPLIT_PLANNING` | `grill-with-docs → to-spec → to-tickets` 도중 컨텍스트 단절 시도 | 하나의 기획자 역할 스레드에서 연속 진행 |
| `REDUNDANT_TRIAGE` | `to-tickets` 산출물에 `triage` 중복 적용 시도 | 바로 구현 단계로 전달 |
| `MISSING_SKILL` | 페르소나/프리셋에 선언된 스킬이 로컬 환경에 미설치 | 스킬 설치 또는 대체 절차 합의 |
| `UNAVAILABLE_MODEL` | 페르소나 선호 모델이 `orchestrator_capabilities`에 없음 | 사용 가능한 모델 선택 또는 기본 상속 |
| `UNAVAILABLE_PROVIDER` | 페르소나 선호 프로바이더가 `orchestrator_capabilities`에 없음 | 사용 가능한 프로바이더 선택 또는 기본 상속 |
