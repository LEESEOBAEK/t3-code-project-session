#!/usr/bin/env node
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

function unquote(value) {
  const trimmed = value.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

function stripInlineComment(raw) {
  let inSingle = false;
  let inDouble = false;
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    if (ch === "'" && !inDouble) inSingle = !inSingle;
    else if (ch === '"' && !inSingle) inDouble = !inDouble;
    else if (ch === '#' && !inSingle && !inDouble && (i === 0 || /\s/.test(raw[i - 1]))) {
      return raw.slice(0, i).trim();
    }
  }
  return raw.trim();
}

function parseScalar(raw) {
  const val = unquote(stripInlineComment(raw));
  if (val === 'true') return true;
  if (val === 'false') return false;
  if (val === 'null' || val === '') return null;
  if (val.startsWith('[') && val.endsWith(']')) {
    const inner = val.slice(1, -1).trim();
    if (!inner) return [];
    return inner.split(',').map((item) => unquote(item));
  }
  return val;
}

function parseFrontmatter(content) {
  const normalized = content.replace(/\r\n/g, '\n');
  const match = normalized.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!match) {
    return { data: null, body: normalized };
  }

  const lines = match[1].split('\n');
  const body = match[2].trim();
  const data = {};
  let currentKey = null;
  let currentListItem = null;

  for (const rawLine of lines) {
    if (!rawLine.trim() || rawLine.trim().startsWith('#')) continue;
    const indent = rawLine.length - rawLine.trimStart().length;
    const line = rawLine.trim();

    if (indent === 0) {
      currentListItem = null;
      const colonIdx = line.indexOf(':');
      if (colonIdx === -1) continue;
      const key = line.slice(0, colonIdx).trim();
      const rest = line.slice(colonIdx + 1).trim();
      currentKey = key;
      const cleaned = stripInlineComment(rest);
      if (cleaned === '') {
        data[key] = null;
      } else {
        data[key] = parseScalar(cleaned);
      }
      continue;
    }

    if (line.startsWith('- ') && currentKey) {
      if (!Array.isArray(data[currentKey])) data[currentKey] = [];
      const itemText = line.slice(2).trim();
      const colonIdx = itemText.indexOf(':');
      if (colonIdx !== -1 && !itemText.startsWith('"') && !itemText.startsWith("'")) {
        const obj = {};
        const k = itemText.slice(0, colonIdx).trim();
        const v = itemText.slice(colonIdx + 1).trim();
        obj[k] = v === '' ? [] : parseScalar(v);
        data[currentKey].push(obj);
        currentListItem = obj;
      } else {
        data[currentKey].push(parseScalar(itemText));
        currentListItem = null;
      }
      continue;
    }

    if (currentListItem && line.includes(':')) {
      const colonIdx = line.indexOf(':');
      const k = line.slice(0, colonIdx).trim();
      const v = line.slice(colonIdx + 1).trim();
      currentListItem[k] = v === '' ? [] : parseScalar(v);
    }
  }

  return { data, body };
}

function readMarkdownDir(dirPath, source, errors) {
  const map = new Map();
  if (!dirPath || !fs.existsSync(dirPath)) return map;

  const entries = fs.readdirSync(dirPath, { withFileTypes: true });
  for (const entry of entries) {
    if (!entry.isFile() || !entry.name.endsWith('.md')) continue;
    const filePath = path.join(dirPath, entry.name);
    const content = fs.readFileSync(filePath, 'utf8');
    const { data, body } = parseFrontmatter(content);
    if (!data) {
      errors.push({
        code: 'INVALID_FRONTMATTER',
        filePath,
        message: `프론트매터(---) 형식이 올바르지 않습니다: ${filePath}`,
      });
      continue;
    }
    const name = data.name || path.basename(entry.name, '.md');
    map.set(name, { ...data, name, body, source, filePath });
  }
  return map;
}

export function getDefaultSkillDirs(projectRoot) {
  const home = os.homedir();
  const dirs = [
    path.join(home, '.agents', 'skills'),
    path.join(home, '.gemini', 'skills'),
    path.join(home, '.claude', 'skills'),
    path.join(home, '.codex', 'skills'),
  ];
  if (projectRoot) {
    dirs.push(path.join(projectRoot, 'skills'));
  }
  return dirs;
}

function discoverInstalledSkills(skillDirs) {
  const installed = new Set();
  for (const dirPath of skillDirs) {
    if (!dirPath || !fs.existsSync(dirPath)) continue;
    const entries = fs.readdirSync(dirPath, { withFileTypes: true });
    for (const entry of entries) {
      if (!entry.isDirectory() || entry.name.startsWith('.')) continue;
      const skillFile = path.join(dirPath, entry.name, 'SKILL.md');
      if (fs.existsSync(skillFile)) {
        installed.add(entry.name);
      }
    }
  }
  return installed;
}

export function getDefaultBundledRoot() {
  const candidate = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const hasPersonas = fs.existsSync(path.join(candidate, 'personas'));
  const hasPresets = fs.existsSync(path.join(candidate, 'presets'));
  return hasPersonas || hasPresets ? candidate : null;
}

export function loadRegistry({
  bundledRoot = getDefaultBundledRoot(),
  globalRoot = path.join(os.homedir(), '.agents'),
  projectRoot = path.join(process.cwd(), '.agents'),
  skillDirs,
} = {}) {
  const errors = [];
  const personas = new Map();
  const presets = new Map();

  const layers = [
    ['bundled', bundledRoot],
    ['global', globalRoot],
    ['project', projectRoot],
  ];

  for (const [source, root] of layers) {
    if (!root) continue;
    for (const [name, item] of readMarkdownDir(path.join(root, 'personas'), source, errors)) {
      personas.set(name, item);
    }
    for (const [name, item] of readMarkdownDir(path.join(root, 'presets'), source, errors)) {
      presets.set(name, item);
    }
  }

  const resolvedSkillDirs = skillDirs ?? getDefaultSkillDirs(projectRoot);
  const installedSkills = discoverInstalledSkills(resolvedSkillDirs);

  return { personas, presets, installedSkills, errors };
}

const VALID_MODES = new Set(['role-thread', 'delegated-task', 'hybrid']);

function collectMissingSkillWarnings({ skills, installedSkills, target, label, recommendation, warnings, seenSkills }) {
  if (!Array.isArray(skills)) return;
  for (const skill of skills) {
    if (installedSkills.has(skill)) continue;
    if (seenSkills && seenSkills.has(skill)) continue;
    if (seenSkills) seenSkills.add(skill);
    warnings.push({
      code: 'MISSING_SKILL',
      severity: 'warning',
      target,
      skill,
      message: `${label}에 지정된 스킬 '${skill}'이 현재 환경에 설치되어 있지 않습니다.`,
      recommendation: recommendation(skill),
    });
  }
}

export function validateRegistry(registry) {
  const errors = [...(registry.errors ?? [])];
  const warnings = [];
  const { personas, presets, installedSkills } = registry;

  for (const [name, persona] of personas.entries()) {
    for (const field of ['name', 'title', 'mode']) {
      if (!persona[field]) {
        errors.push({
          code: 'MISSING_PERSONA_FIELD',
          target: name,
          filePath: persona.filePath,
          message: `페르소나 '${name}'에 필수 항목 '${field}'가 없습니다.`,
        });
      }
    }
    if (persona.mode && !VALID_MODES.has(persona.mode)) {
      errors.push({
        code: 'INVALID_PERSONA_MODE',
        target: name,
        filePath: persona.filePath,
        message: `페르소나 '${name}'의 실행 방식('${persona.mode}')이 올바르지 않습니다. (role-thread, delegated-task, hybrid 중 선택)`,
      });
    }
    if (!Array.isArray(persona.skills)) {
      errors.push({
        code: 'INVALID_PERSONA_SKILLS',
        target: name,
        filePath: persona.filePath,
        message: `페르소나 '${name}'의 skills 항목은 목록 형태여야 합니다.`,
      });
    } else {
      collectMissingSkillWarnings({
        skills: persona.skills,
        installedSkills,
        target: name,
        label: `페르소나 '${name}'`,
        recommendation: (skill) => `스킬 '${skill}'을 설치하거나 페르소나 파일(${persona.filePath})에서 목록을 조정하세요.`,
        warnings,
      });
    }
  }

  for (const [name, preset] of presets.entries()) {
    for (const field of ['name', 'title']) {
      if (!preset[field]) {
        errors.push({
          code: 'MISSING_PRESET_FIELD',
          target: name,
          filePath: preset.filePath,
          message: `팀 프리셋 '${name}'에 필수 항목 '${field}'가 없습니다.`,
        });
      }
    }
    if (!Array.isArray(preset.fit_for) || preset.fit_for.length === 0) {
      errors.push({
        code: 'MISSING_PRESET_FIT_FOR',
        target: name,
        filePath: preset.filePath,
        message: `팀 프리셋 '${name}'에 적합한 작업(fit_for) 목록이 비어 있습니다.`,
      });
    }
    if (!Array.isArray(preset.avoid_when) || preset.avoid_when.length === 0) {
      errors.push({
        code: 'MISSING_PRESET_AVOID_WHEN',
        target: name,
        filePath: preset.filePath,
        message: `팀 프리셋 '${name}'에 피해야 할 상황(avoid_when) 목록이 비어 있습니다.`,
      });
    }
    if (!Array.isArray(preset.steps) || preset.steps.length === 0) {
      errors.push({
        code: 'MISSING_PRESET_STEPS',
        target: name,
        filePath: preset.filePath,
        message: `팀 프리셋 '${name}'에 단계(steps) 정의가 없습니다.`,
      });
      continue;
    }

    for (const step of preset.steps) {
      const personaName = step.persona;
      if (!personaName) {
        errors.push({
          code: 'MISSING_STEP_PERSONA',
          target: name,
          filePath: preset.filePath,
          message: `팀 프리셋 '${name}'의 단계에 담당 페르소나가 지정되지 않았습니다.`,
        });
        continue;
      }
      if (personaName !== 'coordinator' && !personas.has(personaName)) {
        errors.push({
          code: 'UNKNOWN_PERSONA',
          target: name,
          filePath: preset.filePath,
          message: `팀 프리셋 '${name}'이 정의되지 않은 페르소나 '${personaName}'을 참조합니다.`,
        });
      }
      collectMissingSkillWarnings({
        skills: step.skills,
        installedSkills,
        target: `${name}:${personaName}`,
        label: `팀 프리셋 '${name}'(${personaName} 단계)`,
        recommendation: (skill) => `스킬 '${skill}'을 설치하거나 대체 절차로 진행할지 확인하세요.`,
        warnings,
      });
    }
  }

  return {
    ok: errors.length === 0,
    errors,
    warnings,
  };
}

function findRecommendedPresets(presets, taskType) {
  if (!taskType) return [];
  const normalized = taskType.toLowerCase();
  const matches = [];
  for (const [name, preset] of presets.entries()) {
    const fitFor = Array.isArray(preset.fit_for) ? preset.fit_for.map((s) => String(s).toLowerCase()) : [];
    if (fitFor.includes(normalized)) {
      matches.push(name);
    }
  }
  return matches;
}

export function checkSessionFit({
  registry,
  presetName,
  taskType,
  requestedPersonas = [],
  parallelWriteCount = 1,
  isolatedWorktrees = false,
  singleThreadMultiTicket = false,
  splitPlanningContext = false,
  runTriageAfterToTickets = false,
  skipSpecForNewFeature = false,
  availableModels = null,
  availableProviders = null,
} = {}) {
  const errors = [];
  const warnings = [];
  const { personas, presets, installedSkills } = registry;

  let activePreset = null;
  if (presetName) {
    activePreset = presets.get(presetName);
    if (!activePreset) {
      errors.push({
        code: 'UNKNOWN_PRESET',
        target: presetName,
        message: `팀 프리셋 '${presetName}'을 찾을 수 없습니다.`,
      });
    }
  }

  if (activePreset && taskType) {
    const normalizedType = taskType.toLowerCase();
    const avoidList = Array.isArray(activePreset.avoid_when)
      ? activePreset.avoid_when.map((item) => String(item).toLowerCase())
      : [];
    if (avoidList.includes(normalizedType)) {
      const recommended = findRecommendedPresets(presets, normalizedType);
      const recText =
        recommended.length > 0
          ? `'${recommended.join("', '")}' 팀 프리셋으로 전환하는 것을 권장합니다.`
          : '작업 성격에 맞는 팀 프리셋을 다시 선택하거나 필요한 역할만 최소 구성으로 진행하세요.';
      warnings.push({
        code: 'PRESET_TASK_MISMATCH',
        severity: 'warning',
        target: presetName,
        message: `선택한 팀 프리셋 '${presetName}'은 '${taskType}' 성격의 작업에는 적합하지 않습니다.`,
        recommendation: recText,
      });
    }
  }

  if (skipSpecForNewFeature) {
    warnings.push({
      code: 'PRESET_TASK_MISMATCH',
      severity: 'warning',
      target: presetName ?? 'session',
      message: '새 기능 작업인데 명세 정리 없이 바로 구현으로 들어가려 합니다.',
      recommendation: '기획자 역할 스레드에서 인터뷰(grill-with-docs) → 명세(to-spec) → 티켓 분할(to-tickets)을 먼저 완료하세요.',
    });
  }

  if (parallelWriteCount > 1 && !isolatedWorktrees) {
    warnings.push({
      code: 'PARALLEL_WRITE_CONFLICT',
      severity: 'warning',
      target: 'execution',
      message: `같은 작업 폴더에서 ${parallelWriteCount}개의 코드 수정 작업을 격리 없이 동시에 실행하려 합니다.`,
      recommendation: '동시 코드 수정은 worktree 기반 위임 작업(isolation: "worktree")으로 격리하거나 순차 실행하세요.',
    });
  }

  if (singleThreadMultiTicket) {
    warnings.push({
      code: 'CONTEXT_HYGIENE_MULTI_TICKET',
      severity: 'warning',
      target: 'builder',
      message: '여러 티켓을 하나의 개발자 역할 스레드에서 이어서 구현하면 이전 대화가 남아 컨텍스트가 섞일 수 있습니다.',
      recommendation: '티켓마다 새 컨텍스트(freshContext: true)로 전환하거나 티켓별 worktree 위임 작업으로 실행하세요.',
    });
  }

  if (splitPlanningContext) {
    warnings.push({
      code: 'CONTEXT_HYGIENE_SPLIT_PLANNING',
      severity: 'warning',
      target: 'planner',
      message: '기획 단계(grill-with-docs → to-spec → to-tickets) 중간에 컨텍스트를 끊으면 설계 맥락이 유실됩니다.',
      recommendation: '인터뷰부터 티켓 분할까지는 하나의 기획자 역할 스레드에서 연속으로 진행하세요.',
    });
  }

  if (runTriageAfterToTickets) {
    warnings.push({
      code: 'REDUNDANT_TRIAGE',
      severity: 'warning',
      target: 'planner',
      message: 'to-tickets로 이미 정리된 티켓에 triage 절차를 중복 적용하려 합니다.',
      recommendation: 'to-tickets 산출물은 바로 구현 단계로 넘기고, triage는 외부/미분류 이슈에만 사용하세요.',
    });
  }

  const seenMissingSkills = new Set();
  const personaNamesToCheck = new Set(requestedPersonas);
  if (activePreset && Array.isArray(activePreset.steps)) {
    for (const step of activePreset.steps) {
      if (step.persona && step.persona !== 'coordinator') {
        personaNamesToCheck.add(step.persona);
      }
      collectMissingSkillWarnings({
        skills: step.skills,
        installedSkills,
        target: `${presetName}:${step.persona}`,
        label: `선택한 팀 프리셋 '${presetName}'(${step.persona} 단계)`,
        recommendation: (skill) => `스킬 '${skill}'을 설치하거나 해당 단계의 대체 진행 방식을 합의하세요.`,
        warnings,
        seenSkills: seenMissingSkills,
      });
    }
  }

  for (const personaName of personaNamesToCheck) {
    const persona = personas.get(personaName);
    if (!persona) {
      errors.push({
        code: 'UNKNOWN_PERSONA',
        target: personaName,
        message: `페르소나 '${personaName}'을 찾을 수 없습니다.`,
      });
      continue;
    }

    collectMissingSkillWarnings({
      skills: persona.skills,
      installedSkills,
      target: personaName,
      label: `페르소나 '${personaName}'`,
      recommendation: (skill) => `스킬 '${skill}'을 설치하거나 페르소나 정의에서 제외할지 결정하세요.`,
      warnings,
      seenSkills: seenMissingSkills,
    });

    if (Array.isArray(availableModels) && typeof persona.model === 'string' && persona.model) {
      if (!availableModels.includes(persona.model)) {
        warnings.push({
          code: 'UNAVAILABLE_MODEL',
          severity: 'warning',
          target: personaName,
          model: persona.model,
          message: `페르소나 '${personaName}'의 선호 모델 '${persona.model}'은 현재 환경에서 사용할 수 없습니다.`,
          recommendation: `사용 가능한 모델 중 하나로 대체하거나 기본 상속 모델을 사용하도록 확인하세요.`,
        });
      }
    }

    if (Array.isArray(availableProviders) && typeof persona.provider === 'string' && persona.provider) {
      if (!availableProviders.includes(persona.provider)) {
        warnings.push({
          code: 'UNAVAILABLE_PROVIDER',
          severity: 'warning',
          target: personaName,
          provider: persona.provider,
          message: `페르소나 '${personaName}'의 선호 프로바이더 '${persona.provider}'는 현재 환경에서 사용할 수 없습니다.`,
          recommendation: `사용 가능한 프로바이더로 대체하거나 기본 상속 설정을 사용하도록 확인하세요.`,
        });
      }
    }
  }

  return {
    ok: errors.length === 0,
    errors,
    warnings,
  };
}

export function initSessionManifest({
  repoRoot = process.cwd(),
  sessionName,
  goal,
  presetName = 'custom',
  roles = [],
  overwrite = false,
} = {}) {
  if (!sessionName || !goal) {
    throw new Error('sessionName과 goal은 필수입니다.');
  }
  const safeName = sessionName
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9가-힣-_]+/g, '-')
    .replace(/^-+|-+$/g, '');
  const sessionDir = path.join(repoRoot, '.scratch', safeName);
  const artifactsDir = path.join(sessionDir, 'artifacts');
  const manifestPath = path.join(sessionDir, 'session.md');

  fs.mkdirSync(artifactsDir, { recursive: true });

  if (!fs.existsSync(manifestPath) || overwrite) {
    const roleRows =
      roles.length > 0
        ? roles.map((r) => `| ${r} | (미생성) | 대기 | - |`).join('\n')
        : '| (미배정) | - | - | - |';
    const content = [
      `# 세션 기록서: ${safeName}`,
      '',
      `- **목표**: ${goal}`,
      `- **팀 프리셋**: ${presetName}`,
      `- **현재 단계**: 준비`,
      `- **상태**: 진행 중`,
      '',
      '## 참여 역할 스레드',
      '',
      '| 페르소나 | 역할 스레드 링크 / 위임 작업 ID | 상태 | 주요 산출물 |',
      '| --- | --- | --- | --- |',
      roleRows,
      '',
      '## 확인 지점 이력',
      '',
      '- [ ] 확인 지점 1 (코드 작성 전: 기획·설계 확정)',
      '- [ ] 확인 지점 2 (최종 완료 전: 검토·회고 확정)',
      '',
      '## 주요 결정 사항',
      '',
      '- (진행하면서 기록)',
      '',
    ].join('\n');
    fs.writeFileSync(manifestPath, content, 'utf8');
  }

  return { sessionDir, artifactsDir, manifestPath };
}

function parseCliArgs(argv) {
  const args = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token.startsWith('--')) {
      const key = token.slice(2);
      const next = argv[i + 1];
      if (!next || next.startsWith('--')) {
        args[key] = true;
      } else {
        args[key] = next;
        i++;
      }
    } else {
      args._.push(token);
    }
  }
  return args;
}

function runCli() {
  const args = parseCliArgs(process.argv.slice(2));
  const command = args._[0] || 'validate';
  const bundledRoot =
    args['bundled-root'] === '' || args['no-bundled']
      ? null
      : args['bundled-root'] || undefined;
  const globalRoot = args['global-root'] || path.join(os.homedir(), '.agents');
  const projectRoot = args['project-root'] || path.join(process.cwd(), '.agents');
  const skillDirs = args['skill-dirs']
    ? String(args['skill-dirs']).split(path.delimiter).filter(Boolean)
    : undefined;

  if (command === 'init-session') {
    const roles = args.roles ? String(args.roles).split(',').map((s) => s.trim()).filter(Boolean) : [];
    const result = initSessionManifest({
      repoRoot: args['repo-root'] || process.cwd(),
      sessionName: args.session,
      goal: args.goal,
      presetName: args.preset || 'custom',
      roles,
      overwrite: Boolean(args.overwrite),
    });
    console.log(JSON.stringify({ ok: true, ...result }, null, 2));
    return;
  }

  const registry = loadRegistry({ bundledRoot, globalRoot, projectRoot, skillDirs });

  if (command === 'validate') {
    const result = validateRegistry(registry);
    console.log(
      JSON.stringify(
        {
          ok: result.ok,
          personas: [...registry.personas.values()].map((p) => ({
            name: p.name,
            title: p.title,
            mode: p.mode,
            source: p.source,
            skills: p.skills,
          })),
          presets: [...registry.presets.values()].map((p) => ({
            name: p.name,
            title: p.title,
            source: p.source,
          })),
          errors: result.errors,
          warnings: result.warnings,
        },
        null,
        2,
      ),
    );
    if (!result.ok) process.exitCode = 1;
    return;
  }

  if (command === 'check') {
    const parseCsv = (val) => (val ? String(val).split(',').map((s) => s.trim()).filter(Boolean) : []);
    const requestedPersonas = parseCsv(args.personas);
    const availableModels = args['available-models'] ? parseCsv(args['available-models']) : null;
    const availableProviders = args['available-providers'] ? parseCsv(args['available-providers']) : null;
    const result = checkSessionFit({
      registry,
      presetName: args.preset,
      taskType: args['task-type'],
      requestedPersonas,
      parallelWriteCount: args['parallel-writes'] ? Number(args['parallel-writes']) : 1,
      isolatedWorktrees: Boolean(args['isolated-worktrees']),
      singleThreadMultiTicket: Boolean(args['single-thread-multi-ticket']),
      splitPlanningContext: Boolean(args['split-planning-context']),
      runTriageAfterToTickets: Boolean(args['run-triage-after-to-tickets']),
      skipSpecForNewFeature: Boolean(args['skip-spec-for-new-feature']),
      availableModels,
      availableProviders,
    });
    console.log(JSON.stringify(result, null, 2));
    if (!result.ok) process.exitCode = 1;
    return;
  }

  console.error(`알 수 없는 명령입니다: ${command} (validate | check | init-session)`);
  process.exitCode = 1;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
if (isMain) {
  runCli();
}
