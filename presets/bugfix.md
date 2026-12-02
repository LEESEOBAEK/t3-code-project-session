---
name: bugfix
title: 버그 원인 진단 및 수정
fit_for:
  - bug
  - regression
  - incident
avoid_when:
  - new-feature
  - unclear-large-task
  - architecture-change
steps:
  - persona: builder
    skills: [diagnosing-bugs]
    context: fresh
    gate_after: approval-before-code
  - persona: builder
    skills: [tdd]
    context: continuous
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

1. **개발자 (`builder`)**: `diagnosing-bugs` 절차로 버그 재현과 근본 원인을 확인한 뒤, 수정 방향을 정리해 보고한다.
2. **확인 지점 1 (코드 작성 전)**: 원인 진단과 수정 범위가 맞는지 사용자 확인을 받은 뒤 회귀 테스트(`tdd`)와 함께 수정한다.
3. **검토자 (`reviewer`)**: `code-review`로 수정 범위·기준·회귀 위험을 2축 검토한다. 반려 시 최대 2회까지 수정·재검토를 반복한다.
4. **확인 지점 2 (최종 완료 전)**: 테스트 통과 및 검토 결과를 사용자에게 보고하고 최종 승인을 받는다.
5. **코디네이터 (`coordinator`)**: `retro`로 재발 방지 규칙을 정리하고 참여 역할 스레드를 완료(`settle`) 처리한다.
