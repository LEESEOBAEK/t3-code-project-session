[← README](../../README.md) · [ADR 목록](README.md) · [전체 명세](../spec.md)

# 스레드 간 결과 전달에 파일 기반 세션 폴더 사용

Status: accepted

역할 스레드와 위임 작업 사이의 결과 전달은 긴 대화 내역을 그대로 복사해 넘기지 않고, `.scratch/<세션-이름>/` 폴더의 `session.md`와 단계별 산출물 파일 경로를 통해 주고받는다.

## Considered Options

- **채팅 내역 직접 읽기 전용**: T3 Code의 스레드 읽기 도구로 이전 스레드 대화를 매번 통째로 읽어 다음 역할에 넘길 수 있으나, 시행착오 대화가 함께 섞여 컨텍스트가 빠르게 커지고 최종 결론이 흐려진다.

## Consequences

- 각 페르소나는 작업을 마칠 때 정해진 경로에 결론 문서를 저장하고, 코디네이터는 그 파일 경로와 짧은 요약만 다음 역할에 전달한다.
- 사용자는 세션 진행 중이나 종료 후에도 `.scratch/<세션-이름>/` 폴더만 열어 전체 흐름과 최종 산출물을 한눈에 확인할 수 있다.

---

[← 이전: ADR-0001](0001-hybrid-goal-scoped-sessions.md) · [ADR 목록](README.md) · [다음: ADR-0003 →](0003-matt-pocock-workflow-and-extensible-registry.md)
