[← README](README.md) · [용어집](GLOSSARY.md) · [코드 기준](CODING_STANDARDS.md) · [스키마 문서](skills/project-session/references/schemas-and-warnings.md)

# 기여하기 (Contributing)

`t3-code-project-session`은 코드 수정 없이 **마크다운 파일 1개**만으로도 새로운 **페르소나**나 **팀 프리셋**을 확장할 수 있도록 설계된 오픈소스 프로토타입입니다.  
실무에서 유용했던 역할 정의(예: 보안 감사관, UI 디자이너, QA, 테크니컬 라이터)나 팀 흐름을 편하게 공유해 주세요.

## 3단계로 페르소나 · 팀 프리셋 추가하기

### 1단계. 마크다운 파일 작성

저장소를 포크·클론한 뒤, 아래 위치에 새 마크다운 파일을 추가합니다.

- **페르소나**: `personas/<이름>.md`
- **팀 프리셋**: `presets/<이름>.md`

필수 frontmatter와 섹션 규격은 [schemas-and-warnings.md](skills/project-session/references/schemas-and-warnings.md)를 참고해 주세요.

<details>
<summary><strong>새 페르소나 최소 예시 (<code>personas/security-auditor.md</code>)</strong></summary>

```markdown
---
name: security-auditor
title: 보안 감사관
mode: role-thread
skills:
  - code-review
---

## 역할
인증, 권한, 입력 검증, 민감 정보 노출 관점에서 변경 사항을 점검한다.

## 해야 할 일
- 위험도와 재현 경로를 포함한 보안 검토 결과를 정리한다.

## 하지 말아야 할 일
- 코드를 직접 수정하지 않고 수정 권고안을 개발자에게 전달한다.

## 결과물 규칙
- 저장 경로: `.scratch/<세션-이름>/artifacts/security-audit.md`
```

</details>

### 2단계. 전역 동기화 및 검증 실행

`personas/`, `presets/`, `skills/project-session/`, `scripts/project-session-validator.mjs` 중 하나라도 수정했다면 반드시 `npm run sync` 후 `npm run check`를 실행합니다.

```bash
npm run sync
npm run check
```

- `npm run sync`: 저장소 원본을 번들 및 `~/.agents/`에 동기화합니다.
- `npm run check`: 단위 테스트, 페르소나·프리셋 스키마 검증, 저장소 ↔ `~/.agents/` 해시 일치를 한 번에 확인합니다.

### 3단계. Pull Request 제출

PR을 열면 `.github/PULL_REQUEST_TEMPLATE.md` 체크리스트가 자동으로 채워집니다. 제출 전 아래 3가지만 확인해 주세요.

1. **표준 용어 일관성**: [GLOSSARY.md](GLOSSARY.md)의 용어(`프로젝트 세션`, `페르소나`, `코디네이터`, `역할 스레드`, `위임 작업`, `팀 프리셋`, `세션 기록서`, `확인 지점`)를 사용합니다.
2. **확인 지점 및 컨텍스트 위생**: 코드를 수정하는 **팀 프리셋**은 구현 전·종료 전 2단계 **확인 지점**을 두고, 구현 티켓은 새 컨텍스트(`freshContext`) 또는 `worktree` **위임 작업**으로 격리합니다([CODING_STANDARDS.md](CODING_STANDARDS.md)).
3. **민감 정보 제외**: 개인 로컬 경로, 이메일, API 키, `.scratch/` 내부 세션 파일이 커밋에 포함되지 않았는지 확인합니다.

## 버그 제보 및 아이디어 제안

코드를 직접 작성하지 않아도 이슈 템플릿으로 문제를 제보하거나 새 페르소나·팀 프리셋을 제안할 수 있습니다.

- **버그 제보**: [`.github/ISSUE_TEMPLATE/bug_report.yml`](.github/ISSUE_TEMPLATE/bug_report.yml)
- **페르소나 / 팀 프리셋 제안**: [`.github/ISSUE_TEMPLATE/persona_or_preset.yml`](.github/ISSUE_TEMPLATE/persona_or_preset.yml)
