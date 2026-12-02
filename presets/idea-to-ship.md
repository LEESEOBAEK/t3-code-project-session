---
name: idea-to-ship
title: 새 기능 기획부터 배포까지
fit_for:
  - new-feature
  - feature
  - product-change
avoid_when:
  - bug
  - regression
  - trivial-fix
steps:
  - persona: planner
    skills: [grill-with-docs, to-spec, to-tickets]
    context: continuous
    gate_after: approval-before-code
  - persona: architect
    skills: [prototype, codebase-design]
    context: continuous
    optional: true
    gate_after: approval-before-code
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

1. **기획자 (`planner`)**: 하나의 연속 역할 스레드에서 인터뷰(`grill-with-docs`) → 명세(`to-spec`) → 티켓 분할(`to-tickets`)을 끊김 없이 완료한다.
2. **설계자 (`architect`, 선택)**: 인터페이스 경계나 상태 모델이 불확실할 때만 참여해 `prototype`·`codebase-design`으로 검증한다.
3. **확인 지점 1 (코드 작성 전)**: 코디네이터가 명세·티켓·설계 요약을 사용자에게 보고하고 구현 승인을 받는다.
4. **개발자 (`builder`)**: 티켓마다 새 컨텍스트(`freshContext: true` 또는 병렬 시 `worktree` 위임 작업)로 `implement` + `tdd`를 실행한다.
5. **검토자 (`reviewer`)**: `code-review`로 기준 + 명세 2축 검토를 수행한다. 반려 시 코디네이터가 최대 2회까지 개발자에게 수정·재검토를 돌려보낸다.
6. **확인 지점 2 (최종 완료 전)**: 검토 통과 결과를 사용자에게 보고하고 최종 승인을 받는다.
7. **코디네이터 (`coordinator`)**: `retro`로 규칙·환경 개선점을 정리하고 참여 역할 스레드를 완료(`settle`) 처리한다.
