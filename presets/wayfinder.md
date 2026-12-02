---
name: wayfinder
title: 대형·불명확 과제 탐색 및 구현
fit_for:
  - unclear-large-task
  - architecture-change
  - greenfield
avoid_when:
  - bug
  - trivial-fix
  - quick-patch
steps:
  - persona: planner
    skills: [wayfinder, to-spec, to-tickets]
    context: continuous
  - persona: architect
    skills: [codebase-design, prototype]
    context: continuous
    gate_after: approval-before-code
  - persona: builder
    skills: [implement-spec, tdd]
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

1. **기획자 (`planner`)**: 하나의 연속 역할 스레드에서 `wayfinder`로 방향과 도메인을 탐색한 뒤 `to-spec` → `to-tickets`로 명세와 티켓을 확정한다.
2. **설계자 (`architect`)**: 구조 변경 범위와 모듈 경계를 검토하고, 불확실한 부분은 `prototype`으로 사전 검증한다.
3. **확인 지점 1 (코드 작성 전)**: 기획·설계 확정안을 사용자에게 보고하고 구현 승인을 받는다.
4. **개발자 (`builder`)**: 승인된 명세와 티켓을 `implement-spec` + `tdd`로 티켓마다 새 컨텍스트(`freshContext: true` 또는 `worktree` 위임 작업)에서 구현한다.
5. **검토자 (`reviewer`)**: `code-review`로 기준 + 명세 2축 검토를 수행한다. 반려 시 최대 2회까지 자동 수정·재검토를 반복한다.
6. **확인 지점 2 (최종 완료 전)**: 전체 결과를 사용자에게 보고하고 최종 승인을 받는다.
7. **코디네이터 (`coordinator`)**: `retro`로 학습 내용을 정리하고 참여 역할 스레드를 완료(`settle`) 처리한다.
