---
name: project-session
description: "T3 Code에서 목표 단위 프로젝트 세션을 열어 페르소나별 역할 스레드와 위임 작업을 조율하는 코디네이터 스킬. 자연어 목표로 팀을 자동 추천하거나 팀 프리셋(idea-to-ship, bugfix, wayfinder, 커스텀)으로 세션을 시작할 때, 또는 새 페르소나·팀 프리셋을 추가할 때 사용한다."
---

# 프로젝트 세션 코디네이터 (`$project-session`)

당신은 **코디네이터**로서 사용자의 목표 작업을 **프로젝트 세션** 단위로 열고, **역할 스레드**와 **위임 작업**에 일을 나누어 결과를 모은다. 사용자 안내에는 쉬운 한국어와 프로젝트 `GLOSSARY.md` 용어(프로젝트 세션, 페르소나, 코디네이터, 역할 스레드, 위임 작업, 팀 프리셋, 세션 기록서, 확인 지점)를 사용한다.

검증기 스크립트 경로: `~/.agents/skills/project-session/scripts/project-session-validator.mjs` (리포지토리 원본: `scripts/project-session-validator.mjs`).

## 분기: 새 페르소나·팀 프리셋 추가 요청

사용자가 새 페르소나(예: UI 디자이너, 리서처)나 커스텀 팀 프리셋 생성을 요청하면 [schemas-and-warnings.md](references/schemas-and-warnings.md)를 읽고 규격에 맞는 마크다운 파일 1개를 전역(`~/.agents/`) 또는 프로젝트 로컬(`.agents/`)에 작성한 뒤, 아래 검증 명령으로 오류가 없는지 확인하고 끝낸다.

```bash
node ~/.agents/skills/project-session/scripts/project-session-validator.mjs validate
```

## 1단계: 레지스트리 확인 및 팀 구성 제안

1. 검증기 `validate`를 실행해 번들 기본값 → 전역(`~/.agents/`) → 프로젝트 로컬(`.agents/`) 순으로 병합된 페르소나와 팀 프리셋 목록, 스키마 오류, 누락 스킬을 확인한다. (동일 이름이면 뒤 계층이 우선한다.)
2. 사용자가 팀 프리셋 이름을 지정했으면 해당 프리셋을 선택한다. 자연어 목표만 말했으면 작업 성격에 맞는 팀 프리셋(`idea-to-ship`, `bugfix`, `wayfinder`, 또는 커스텀)과 참여 페르소나를 추천한다.
3. 페르소나에 선호 `provider`/`model`이 지정되어 있으면 `orchestrator_capabilities`로 현재 환경 지원 여부를 확인한다.

**완료 조건**: 사용할 팀 프리셋(또는 페르소나 목록)과 모델 가용성이 확인된 상태.

## 2단계: 상황 부적합 사전 점검 (필수 게이트)

세션을 열기 전과 단계 전환 시 아래 명령으로 적합성을 점검한다. 상세 경고 기준은 [schemas-and-warnings.md](references/schemas-and-warnings.md)를 참고한다.

```bash
node ~/.agents/skills/project-session/scripts/project-session-validator.mjs check \
  --preset <프리셋> --task-type <bug|new-feature|unclear-large-task|...> \
  [--personas <p1,p2>] [--parallel-writes <N>] [--isolated-worktrees] \
  [--single-thread-multi-ticket] [--split-planning-context] \
  [--run-triage-after-to-tickets] [--skip-spec-for-new-feature] \
  [--available-models <m1,m2>] [--available-providers <pr1,pr2>]
```

경고가 하나라도 있으면 **진행 전에** 경고 내용과 권장 대안을 쉬운 한국어로 제시하고 사용자 선택을 받는다.
- 작업 성격과 프리셋 불일치 (예: 단순 버그에 `wayfinder`, 대형 과제에 `bugfix`, 새 기능인데 명세 없이 바로 구현)
- 컨텍스트 위생 위반 위험 (기획 `grill-with-docs → to-spec → to-tickets` 중도 단절, 여러 티켓을 단일 개발자 스레드에 누적)
- 병렬 코드 수정 충돌 위험 (격리 `worktree` 없이 같은 폴더에서 2개 이상 코드 수정)
- 누락된 로컬 스킬 또는 미지원 모델
- 불필요한 절차 남용 (`to-tickets` 산출물에 `triage` 중복 적용)

**완료 조건**: 경고가 없거나, 사용자가 경고를 확인하고 진행 방향을 확정한 상태.

## 3단계: 세션 기록서 초기화

```bash
node ~/.agents/skills/project-session/scripts/project-session-validator.mjs init-session \
  --session <세션-이름> --goal "<목표>" --preset <프리셋> --roles <역할1,역할2,...>
```

`.scratch/<세션-이름>/session.md`와 `.scratch/<세션-이름>/artifacts/`를 생성한다. 이후 모든 역할 간 인계는 긴 채팅 복사가 아니라 이 폴더의 파일 경로와 짧은 핵심 요약으로만 주고받는다.

**완료 조건**: `session.md`가 생성되고 현재 단계가 기록된 상태.

## 4단계: 역할 스레드 및 위임 작업 실행

각 단계의 페르소나 파일과 부트스트랩 양식([schemas-and-warnings.md](references/schemas-and-warnings.md))을 읽어 지시를 조립한다.

- **역할 스레드 (`role-thread`)**: `create_threads`로 왼쪽 목록에 보이는 독립 스레드를 열고(페르소나의 `provider`/`model` 반영), `t3_thread_send`로 부트스트랩(역할, 금지 사항, 결과물 경로, 필수 `skills` 지침, 이전 산출물 경로)을 보낸 뒤 `t3_thread_wait`로 완료를 기다린다. 스레드 링크(`link`)를 `session.md`에 기록한다.
- **기획자 연속성**: `planner`의 `grill-with-docs → to-spec → to-tickets`는 하나의 역할 스레드에서 컨텍스트를 끊지 않고 연속 진행한다.
- **확인 지점 1 (코드 작성 전)**: 기획·설계(또는 버그 원인 진단)가 끝나면 코드를 고치기 전에 결과를 요약해 사용자 승인을 받고 `session.md`에 기록한다.
- **개발자 컨텍스트 위생 (`builder`)**:
  - 티켓 1건당 새 컨텍스트(`t3_thread_send` with `freshContext: true`, 또는 독립 구현/병렬 수정 시 `delegate_task` with `isolation: "worktree"`)로 실행한다.
  - 여러 파일 수정이 동시에 필요하면 반드시 `worktree` 위임 작업으로 격리한다.
- **검토자 2축 검토 및 반려 루프 (`reviewer`)**:
  - `code-review`로 기준(Standards) + 명세(Spec) 2축 검토를 실행한다.
  - 반려(`CHANGES_REQUESTED`) 시 지적 사항과 보고서 경로를 개발자에게 넘겨 수정·재검토를 **최대 2회**까지 자동 반복한다.
  - 2회 초과 후에도 통과하지 못하면 즉시 중단하고 미해결 항목을 사용자에게 보고해 판단을 구한다.

**완료 조건**: 모든 구현 티켓과 검토가 통과(`PASS`)하고 `session.md`에 산출물 경로가 기록된 상태.

## 5단계: 최종 확인 지점, 회고(`retro`), 스레드 정리(`settle`)

1. **확인 지점 2 (최종 완료 전)**: 구현·테스트·검토 결과를 요약하고 참여 역할 스레드 링크와 `.scratch/<세션-이름>/session.md` 경로를 함께 안내해 최종 승인을 받는다.
2. 승인 후 `retro`로 이번 세션의 규칙·환경 개선점을 정리한다.
3. 세션에 참여한 역할 스레드에 `t3_thread_organize(action: "settle")`을 호출해 완료 상태로 정리하고, `session.md` 상태를 `완료`로 갱신한다.

**완료 조건**: 최종 승인 기록, `retro` 완료, 참여 역할 스레드 `settle` 완료.
