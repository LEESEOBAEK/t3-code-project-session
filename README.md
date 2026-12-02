# T3 Code 프로젝트 세션 (`$project-session`)

> **English Summary & Quick Install**
>
> A goal-scoped multi-agent orchestration skill for **T3 Code** that coordinates persona-based role threads (`planner`, `architect`, `builder`, `reviewer`) and isolated delegated tasks using reusable team presets (`idea-to-ship`, `bugfix`, `wayfinder`), inspired by Matt Pocock's [`mattpocock/skills`](https://github.com/mattpocock/skills) workflow.
>
> ```bash
> # 1. Install prerequisite workflow skills (MIT, by Matt Pocock)
> npx skills@latest add mattpocock/skills
>
> # 2. Install $project-session (includes bundled default personas & presets)
> npx skills add LEESEOBAEK/t3-code-project-session
> ```
>
> Then invoke `$project-session <your goal>` in T3 Code. Default definitions load with 3-tier precedence (`bundled → ~/.agents/ → <project>/.agents/`).

---

하나의 목표 작업을 **페르소나**별 **역할 스레드**와 **위임 작업**으로 나누어 진행하는 T3 Code 오케스트레이션 도구입니다.

## 사전 요구사항

- **T3 Code** (스레드 생성·조율 및 위임 작업 도구 지원)
- **Node.js** 18 이상 (검증기 및 동기화 스크립트 실행용, 외부 npm 패키지 의존성 없음)
- **워크플로 스킬 선행 설치**: 기본 팀 프리셋(`idea-to-ship`, `bugfix`, `wayfinder`)과 페르소나는 Matt Pocock의 [`mattpocock/skills`](https://github.com/mattpocock/skills) (MIT License) 워크플로(`grill-with-docs`, `to-spec`, `to-tickets`, `implement`, `tdd`, `code-review`, `retro` 등)를 참조합니다. 아래 명령으로 먼저 설치하세요.

```bash
npx skills@latest add mattpocock/skills
```

## 설치 방법

### 방법 1: 1줄 스킬 설치 (권장)

스킬 번들에 기본 페르소나 4종과 팀 프리셋 3종이 함께 포함되어 있어, 별도 파일 복사 없이 바로 사용할 수 있습니다.

```bash
npx skills add LEESEOBAEK/t3-code-project-session
```

### 방법 2: 저장소 클론 후 전역 동기화 (직접 수정·기여 시)

```bash
git clone https://github.com/LEESEOBAEK/t3-code-project-session.git
cd t3-code-project-session
npm run sync
npm run check
```

## 빠른 시작

T3 Code 채팅에서 아래처럼 말하면 **코디네이터**(`$project-session`)가 **프로젝트 세션**을 엽니다.

- 자연어 목표: `"$project-session 로그인 화면에 2단계 인증을 추가하고 싶어"` → 작업 성격에 맞는 **팀 프리셋**과 역할 구성을 자동 추천합니다.
- 프리셋 바로 실행: `"$project-session idea-to-ship 프리셋으로 결제 취소 기능 만들어줘"`
- 버그 수정: `"$project-session bugfix 프리셋으로 장바구니 합계 오류 고쳐줘"`

## 기본 제공 구성

페르소나와 팀 프리셋은 **3단계 우선순위(`bundled → global → project`)**로 병합됩니다. 같은 이름이 있으면 뒤 계층이 우선합니다.

1. **번들 기본값 (`bundled`)**: 스킬 내부 `skills/project-session/personas/`, `presets/`
2. **사용자 전역 (`global`)**: `~/.agents/personas/`, `~/.agents/presets/`
3. **프로젝트 로컬 (`project`)**: `<프로젝트>/.agents/personas/`, `<프로젝트>/.agents/presets/`

### 기본 페르소나 4종 (`personas/`)

| 이름 | 역할 | 실행 방식 | 기본 스킬 |
| --- | --- | --- | --- |
| `planner` | 기획자 | 역할 스레드 | `grill-with-docs`, `to-spec`, `to-tickets`, `wayfinder`, `domain-modeling` |
| `architect` | 설계자 | 역할 스레드 | `codebase-design`, `prototype`, `domain-modeling`, `research` |
| `builder` | 개발자 | 혼합형 (티켓별 새 컨텍스트 / `worktree` 위임 작업) | `implement`, `implement-spec`, `tdd`, `diagnosing-bugs` |
| `reviewer` | 검토자 | 역할 스레드 | `code-review`, `codebase-design` |

### 기본 팀 프리셋 3종 (`presets/`)

1. **`idea-to-ship`** (새 기능): 기획자(`grill-with-docs → to-spec → to-tickets`, 연속 컨텍스트) → 선택 설계자(`prototype`) → **[확인 지점 1]** → 개발자(티켓별 새 컨텍스트 `implement` + `tdd`) → 검토자(`code-review`, 반려 시 최대 2회 수정·재검토) → **[확인 지점 2]** → 코디네이터(`retro` + `settle`)
2. **`bugfix`** (버그 수정): 개발자(`diagnosing-bugs`) → **[확인 지점 1]** → 개발자(`tdd` 수정) → 검토자(`code-review`) → **[확인 지점 2]** → 코디네이터(`retro` + `settle`)
3. **`wayfinder`** (대형·불명확 과제): 기획자(`wayfinder → to-spec → to-tickets`) → 설계자(`codebase-design` + `prototype`) → **[확인 지점 1]** → 개발자(`implement-spec` + `tdd`) → 검토자(`code-review`) → **[확인 지점 2]** → 코디네이터(`retro` + `settle`)

## 커스텀 페르소나·팀 프리셋 추가하기

코드 수정 없이 마크다운 파일 1개만 추가하거나, 코디네이터에게 `"UI 디자이너 페르소나와 ui-feature 팀 프리셋 만들어줘"`처럼 자연어로 요청하면 됩니다.

- 모든 프로젝트 공용: `~/.agents/personas/<이름>.md`, `~/.agents/presets/<이름>.md`
- 현재 프로젝트 전용(공용보다 우선): `.agents/personas/<이름>.md`, `.agents/presets/<이름>.md`
- 작성 양식 상세: [schemas-and-warnings.md](skills/project-session/references/schemas-and-warnings.md)

## 검증기 직접 실행

```bash
# 페르소나·프리셋 문법 및 로컬 스킬 설치 여부 점검
node scripts/project-session-validator.mjs validate

# 특정 작업과 프리셋 적합성·주의 경고 점검
node scripts/project-session-validator.mjs check --preset idea-to-ship --task-type new-feature

# 자동 테스트 및 전체 검증(동기화 해시 일치 포함)
npm test
npm run check
```

## 참고 문서

- 상세 명세: [docs/spec.md](docs/spec.md)
- 도메인 용어집: [GLOSSARY.md](GLOSSARY.md)
- 설계 결정 기록(ADR): [docs/adr/](docs/adr/)
- 코딩 및 검토 기준: [CODING_STANDARDS.md](CODING_STANDARDS.md)
- 라이선스: [LICENSE](LICENSE) (MIT)
