[← README](../../README.md) · [전체 명세](../spec.md) · [용어집](../../GLOSSARY.md)

# 아키텍처 결정 기록 (ADR)

`t3-code-project-session`의 핵심 설계 결정과 대안 비교를 기록합니다. 모든 문서는 [GLOSSARY.md](../../GLOSSARY.md)의 표준 용어를 따릅니다.

| 번호 | 제목 | 상태 | 핵심 결정 |
| --- | --- | --- | --- |
| [0001](0001-hybrid-goal-scoped-sessions.md) | 목표 단위 세션과 혼합형 실행 모델 채택 | `accepted` | 목표 작업마다 프로젝트 세션을 열고, 주요 역할은 역할 스레드로, 격리가 필요한 병렬·티켓 작업은 위임 작업으로 분리 |
| [0002](0002-file-based-session-handoff.md) | 스레드 간 결과 전달에 파일 기반 세션 폴더 사용 | `accepted` | 긴 대화 복사 대신 `.scratch/<세션-이름>/session.md`(세션 기록서)와 단계별 산출물 경로로 인계 |
| [0003](0003-matt-pocock-workflow-and-extensible-registry.md) | Matt Pocock 작업 순서 기반 프리셋 및 파일 기반 확장 구조 | `accepted` | 검증된 작업 순서를 기본 팀 프리셋으로 제공하고, 3단계 레지스트리 마크다운 파일로 커스텀 확장 지원 |
