<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/banner-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="assets/banner-light.svg" />
  <img src="assets/banner-light.svg" alt="$project-session — T3 Code Persona Orchestration" width="760" />
</picture>

# T3 Code 프로젝트 세션 (`$project-session`)

하나의 목표 작업을 **페르소나**별 **역할 스레드**와 **위임 작업**으로 조율하는 T3 Code 오케스트레이션 스킬  
Goal-scoped multi-agent orchestration skill for **T3 Code** with persona role threads & isolated delegated tasks

[![License: MIT](https://img.shields.io/badge/License-MIT-2563eb.svg?style=flat-square)](LICENSE)
[![Node.js >= 18](https://img.shields.io/badge/Node.js-%3E%3D18-16a34a.svg?style=flat-square)](package.json)
[![Zero Dependencies](https://img.shields.io/badge/Dependencies-Zero-64748b.svg?style=flat-square)](package.json)
[![T3 Code Skill](https://img.shields.io/badge/T3_Code_Skill-%24project--session-0f172a.svg?style=flat-square)](skills/project-session/SKILL.md)

[English Quick Start](#english-quick-start) · [왜 $project-session인가?](#왜-project-session인가) · [빠른 설치](#빠른-설치) · [동작 구조](#동작-구조) · [기본 구성](#기본-구성) · [기여하기](#기여하기-contributing)

</div>

---

## English Quick Start

A goal-scoped multi-agent orchestration skill for **T3 Code** that keeps long-running work clean by separating persona **role threads** (`planner`, `architect`, `builder`, `reviewer`) from isolated **delegated tasks** (`worktree` / fresh context). Instead of copy-pasting prompts or letting agents edit unchecked, it uses reusable Markdown **team presets** (`idea-to-ship`, `bugfix`, `wayfinder`), file-based handoffs (`.scratch/<session>/session.md`), and two explicit **approval gates**—inspired by Matt Pocock's [`mattpocock/skills`](https://github.com/mattpocock/skills) workflow.

```bash
# 1. Install prerequisite workflow skills (MIT, by Matt Pocock)
npx skills@latest add mattpocock/skills

# 2. Install $project-session (bundled default personas & team presets included)
npx skills add LEESEOBAEK/t3-code-project-session
```

Then run `$project-session <your goal>` in T3 Code. Definitions merge with 3-tier precedence (`bundled → ~/.agents/ → <project>/.agents/`).  
For the full specification and schemas, see [docs/spec.md](docs/spec.md) and [schemas-and-warnings.md](skills/project-session/references/schemas-and-warnings.md).

---

## 왜 `$project-session`인가?

T3 Code에서 큰 작업을 단일 채팅 스레드 하나로 진행할 때 자주 겪는 문제를 구조적으로 해결합니다.

| 기존 방식 (Before) | `$project-session` 적용 후 (After) |
| --- | --- |
| 단일 스레드에서 기획·구현·검토를 이어가다 컨텍스트가 오염됨 | 판단이 필요한 역할은 **역할 스레드**로 분리하고, 구현 티켓은 새 컨텍스트/`worktree` **위임 작업**으로 격리 |
| 매번 역할 프롬프트와 작업 규칙을 복붙해서 반복 설명함 | 3단계 레지스트리(`bundled → global → project`) 기반 마크다운 **페르소나**·**팀 프리셋**으로 즉시 재사용 |
| AI가 확인 없이 코드를 끝까지 수정해 버려 되돌리기 부담스러움 | 코드 작성 전·최종 종료 전 **2단계 확인 지점(Approval Gate)**에서 멈추고 사용자 승인을 받음 |
| 스레드 간 맥락을 옮기기 위해 긴 대화 내역을 수동 복사함 | `.scratch/<세션-이름>/session.md`(**세션 기록서**)와 산출물 파일 경로로 간결하게 핸드오프 |

---

## 빠른 설치

> [!NOTE]
> **사전 요구사항**: **T3 Code**(스레드 생성·조율 및 위임 작업 지원), **Node.js 18 이상**(외부 npm 의존성 없음), 그리고 기본 팀 프리셋이 참조하는 Matt Pocock의 [`mattpocock/skills`](https://github.com/mattpocock/skills) (MIT License) 선행 설치가 필요합니다.

### 방법 1: 2줄 빠른 설치 (권장)

스킬 번들에 기본 페르소나 4종과 팀 프리셋 3종이 함께 포함되어 있어, 별도 파일 복사 없이 바로 사용할 수 있습니다.

```bash
# 1. 선행 워크플로 스킬 설치 (grill-with-docs, to-spec, to-tickets, implement, tdd, code-review, retro 등)
npx skills@latest add mattpocock/skills

# 2. $project-session 스킬 설치
npx skills add LEESEOBAEK/t3-code-project-session
```

<details>
<summary><strong>방법 2: 저장소 클론 후 전역 동기화 (직접 수정·기여 시)</strong></summary>

```bash
git clone https://github.com/LEESEOBAEK/t3-code-project-session.git
cd t3-code-project-session
npm run sync
npm run check
```

`npm run sync`는 저장소의 페르소나·팀 프리셋·스킬을 `~/.agents/`에 동기화하며, `npm run check`는 단위 테스트·스키마 검증·해시 일치를 한 번에 확인합니다.

</details>

## 빠른 시작

T3 Code 채팅에서 아래처럼 입력하면 **코디네이터**(`$project-session`)가 **프로젝트 세션**을 엽니다.

| 상황 | T3 Code 입력 예시 | 코디네이터 동작 |
| --- | --- | --- |
| 자연어 목표 전달 | `$project-session 로그인 화면에 2단계 인증을 추가하고 싶어` | 작업 성격에 맞는 **팀 프리셋**과 역할 구성을 자동 추천 |
| 새 기능 구현 | `$project-session idea-to-ship 프리셋으로 결제 취소 기능 만들어줘` | 기획 → 설계(선택) → 티켓별 구현 → 검토 → 회고 순으로 진행 |
| 버그 수정 | `$project-session bugfix 프리셋으로 장바구니 합계 오류 고쳐줘` | 원인 진단 → 확인 지점 → TDD 수정 → 검토 → 회고 순으로 진행 |
| 대형·불명확 과제 | `$project-session wayfinder 프리셋으로 알림 아키텍처 재설계해줘` | 탐색·명세 → 구조 설계·프로토타입 → 구현 → 검토 순으로 진행 |

## 동작 구조

**코디네이터**는 대화 내역을 길게 복사해 넘기지 않고, `.scratch/<세션-이름>/session.md`(**세션 기록서**)와 단계별 산출물 경로로 역할을 연결합니다.

```mermaid
flowchart LR
    U["사용자"] --> C["코디네이터 ($project-session)"]
    C --> RT["역할 스레드 (기획자 / 설계자 / 검토자)"]
    C --> DT["위임 작업 (개발자, worktree / 새 컨텍스트)"]
    RT <--> SM["세션 기록서 (.scratch/세션/session.md)"]
    DT <--> SM
    C --> G["확인 지점 (Approval Gate)"]
    G -.-> U
```

- **역할 스레드**: 기획자·설계자·검토자처럼 판단과 대화가 중요한 역할은 왼쪽 목록에 독립 스레드로 열어 사용자가 언제든 직접 대화할 수 있습니다.
- **위임 작업**: 여러 파일을 수정하거나 티켓별 깨끗한 환경이 필요한 개발자 작업은 새 컨텍스트(`freshContext`) 또는 격리된 `worktree` 위임 작업으로 실행해 코드 충돌과 컨텍스트 오염을 방지합니다.
- **확인 지점**: 코드 작성 전(기획·설계 확정)과 최종 완료 전, 두 곳에서 코디네이터가 멈추고 사용자 승인을 받습니다.

## 기본 구성

### 3단계 우선순위 (`bundled → global → project`)

페르소나와 팀 프리셋은 아래 순서로 병합되며, 같은 이름이 있으면 **뒤 계층이 우선**합니다.

```mermaid
flowchart LR
    B["1. 번들 기본값 (bundled)"] --> G["2. 사용자 전역 (global)"]
    G --> P["3. 프로젝트 로컬 (project)"]
    P --> R["최종 병합 레지스트리"]
```

| 우선순위 | 계층 | 경로 | 용도 |
| --- | --- | --- | --- |
| 1 | `bundled` | `skills/project-session/personas/`, `presets/` | 1줄 설치만으로 즉시 동작하는 기본 구성 |
| 2 | `global` | `~/.agents/personas/`, `~/.agents/presets/` | 모든 프로젝트에 공통 적용하는 개인 기본 구성 |
| 3 | `project` | `<프로젝트>/.agents/personas/`, `<프로젝트>/.agents/presets/` | 현재 프로젝트 전용 규칙 덮어쓰기·확장 |

### 기본 페르소나 4종 (`personas/`)

| 이름 | 역할 | 실행 방식 | 기본 스킬 |
| --- | --- | --- | --- |
| [`planner`](personas/planner.md) | 기획자 | 역할 스레드 | `grill-with-docs`, `to-spec`, `to-tickets`, `wayfinder`, `domain-modeling` |
| [`architect`](personas/architect.md) | 설계자 | 역할 스레드 | `codebase-design`, `prototype`, `domain-modeling`, `research` |
| [`builder`](personas/builder.md) | 개발자 | 혼합형 (티켓별 새 컨텍스트 / `worktree` 위임 작업) | `implement`, `implement-spec`, `tdd`, `diagnosing-bugs` |
| [`reviewer`](personas/reviewer.md) | 검토자 | 역할 스레드 | `code-review`, `codebase-design` |

### 기본 팀 프리셋 3종 (`presets/`)

| 프리셋 | 추천 상황 | 주요 역할 흐름 | 확인 지점 |
| --- | --- | --- | --- |
| [`idea-to-ship`](presets/idea-to-ship.md) | 새 기능·중형 변경 | 기획자 → 설계자(선택) → 개발자 → 검토자 → 코디네이터 | 구현 전 / 종료 전 |
| [`bugfix`](presets/bugfix.md) | 버그 원인 분석·수정 | 개발자(진단) → 개발자(TDD 수정) → 검토자 → 코디네이터 | 수정 전 / 종료 전 |
| [`wayfinder`](presets/wayfinder.md) | 대형·불명확 과제 | 기획자(탐색·명세) → 설계자(구조·프로토타입) → 개발자 → 검토자 → 코디네이터 | 구현 전 / 종료 전 |

#### `idea-to-ship` 기본 흐름

```mermaid
flowchart LR
    P["기획자: grill-with-docs -> to-spec -> to-tickets (연속)"] --> A["설계자: prototype (선택)"]
    A --> G1{"확인 지점 1"}
    G1 --> B["개발자: 티켓별 새 컨텍스트 implement + tdd"]
    B --> R["검토자: code-review"]
    R -- "반려 (최대 2회)" --> B
    R -- "통과" --> G2{"확인 지점 2"}
    G2 --> C["코디네이터: retro + settle"]
```

<details>
<summary><strong><code>bugfix</code> 및 <code>wayfinder</code> 상세 흐름 보기</strong></summary>

#### `bugfix` 흐름

```mermaid
flowchart LR
    D["개발자: diagnosing-bugs"] --> G1{"확인 지점 1"}
    G1 --> F["개발자: tdd 수정"]
    F --> R["검토자: code-review"]
    R -- "반려 (최대 2회)" --> F
    R -- "통과" --> G2{"확인 지점 2"}
    G2 --> C["코디네이터: retro + settle"]
```

#### `wayfinder` 흐름

```mermaid
flowchart LR
    P["기획자: wayfinder -> to-spec -> to-tickets"] --> A["설계자: codebase-design + prototype"]
    A --> G1{"확인 지점 1"}
    G1 --> B["개발자: implement-spec + tdd"]
    B --> R["검토자: code-review"]
    R -- "반려 (최대 2회)" --> B
    R -- "통과" --> G2{"확인 지점 2"}
    G2 --> C["코디네이터: retro + settle"]
```

</details>

## 커스텀 확장

코드 수정 없이 마크다운 파일 1개만 추가하거나, 코디네이터에게 자연어로 요청해 새 역할과 팀을 만들 수 있습니다.

```text
$project-session UI 디자이너 페르소나와 ui-feature 팀 프리셋 만들어줘
```

- **모든 프로젝트 공용**: `~/.agents/personas/<이름>.md`, `~/.agents/presets/<이름>.md`
- **현재 프로젝트 전용 (공용보다 우선)**: `.agents/personas/<이름>.md`, `.agents/presets/<이름>.md`
- **전체 스키마·주의 경고 코드표**: [schemas-and-warnings.md](skills/project-session/references/schemas-and-warnings.md)

<details>
<summary><strong>커스텀 페르소나 파일 최소 예시 보기</strong></summary>

```markdown
---
name: ui-designer
title: UI 디자이너
mode: role-thread
skills:
  - frontend-design
---

## 역할
화면 구조, 시각 계층, 라이트/다크 모드 가독성을 설계한다.

## 해야 할 일
- 핵심 사용자 동선과 컴포넌트 상태를 명세한다.

## 하지 말아야 할 일
- 구현 세부 코드를 직접 수정하지 않고 설계 문서를 개발자에게 넘긴다.

## 결과물 규칙
- 저장 경로: `.scratch/<세션-이름>/artifacts/ui-design.md`
```

</details>

## 검증기 및 테스트

```bash
# 페르소나·프리셋 문법 및 로컬 스킬 설치 여부 점검
node scripts/project-session-validator.mjs validate

# 특정 작업과 프리셋 적합성·주의 경고 점검
node scripts/project-session-validator.mjs check --preset idea-to-ship --task-type new-feature

# 단위 테스트 및 전체 검증 (레지스트리 + repo <-> ~/.agents/ 해시 일치 포함)
npm test
npm run check
```

## 참고 문서

| 문서 | 설명 |
| --- | --- |
| [docs/spec.md](docs/spec.md) | 프로젝트 세션 전체 명세, 사용자 스토리, 구현·테스트 결정 |
| [GLOSSARY.md](GLOSSARY.md) | 표준 도메인 용어집 (`프로젝트 세션`, `페르소나`, `확인 지점` 등) |
| [docs/adr/](docs/adr/README.md) | 핵심 아키텍처 설계 결정 기록 (ADR 0001~0003) |
| [schemas-and-warnings.md](skills/project-session/references/schemas-and-warnings.md) | 페르소나·팀 프리셋 마크다운 스키마, 부트스트랩 양식, 주의 경고 코드표 |
| [CODING_STANDARDS.md](CODING_STANDARDS.md) | 코드 리뷰 판단 기준 (용어 일관성, 확인 지점, 컨텍스트 위생) |
| [CONTRIBUTING.md](CONTRIBUTING.md) | 새 페르소나·팀 프리셋 3단계 기여 가이드 및 이슈 템플릿 안내 |
| [LICENSE](LICENSE) | MIT 라이선스 |

## 기여하기 (Contributing)

코드 수정 없이 **마크다운 파일 1개**만으로도 새로운 **페르소나**(예: 보안 감사관, UI 디자이너, QA)나 **팀 프리셋**을 PR로 공유할 수 있습니다.

- 자세한 3단계 기여 절차(파일 작성 → `npm run sync` & `npm run check` → PR 제출)는 [CONTRIBUTING.md](CONTRIBUTING.md)를 참고해 주세요.
- 버그 제보나 새 역할 아이디어 제안은 [`.github/ISSUE_TEMPLATE/`](.github/ISSUE_TEMPLATE/) 템플릿으로 등록할 수 있습니다.

## 프로토타입 로드맵 (Roadmap)

- [x] 기본 **페르소나** 4종(`planner`, `architect`, `builder`, `reviewer`) 및 **팀 프리셋** 3종(`idea-to-ship`, `bugfix`, `wayfinder`)
- [x] 3단계 우선순위 레지스트리(`bundled → global → project`) 및 무의존성 검증기(`npm run check`)
- [ ] 커뮤니티 **페르소나**·**팀 프리셋** 사례 확장 (보안 감사, UI 설계, QA 등)
- [ ] 실제 T3 Code 실행 화면 스크린샷 및 짧은 워크플로 데모 추가
- [ ] 프로젝트별 검증 훅 및 프리셋 적합성 경고 규칙 고도화

## 감사의 글 (Credits)

이 프로젝트의 워크플로 구성과 스킬 연계 설계는 Matt Pocock의 [`mattpocock/skills`](https://github.com/mattpocock/skills) (MIT License)에서 영감을 받았습니다.
