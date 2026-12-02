import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

import {
  loadRegistry,
  validateRegistry,
  checkSessionFit,
  initSessionManifest,
} from '../scripts/project-session-validator.mjs';

function makeTempWorkspace() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'project-session-test-'));
  const globalRoot = path.join(root, 'global');
  const projectRoot = path.join(root, 'project');
  fs.mkdirSync(path.join(globalRoot, 'personas'), { recursive: true });
  fs.mkdirSync(path.join(globalRoot, 'presets'), { recursive: true });
  fs.mkdirSync(path.join(projectRoot, 'personas'), { recursive: true });
  fs.mkdirSync(path.join(projectRoot, 'presets'), { recursive: true });
  return { root, globalRoot, projectRoot };
}

test('loadRegistry merges global and project-local personas with project-local precedence', () => {
  const { root, globalRoot, projectRoot } = makeTempWorkspace();
  try {
    fs.writeFileSync(
      path.join(globalRoot, 'personas', 'planner.md'),
      [
        '---',
        'name: planner',
        'title: 기획자 (공용)',
        'mode: role-thread',
        'skills:',
        '  - grill-with-docs',
        '  - to-spec',
        '---',
        '',
        '## 역할',
        '공용 기획자',
      ].join('\n'),
      'utf8',
    );
    fs.writeFileSync(
      path.join(projectRoot, 'personas', 'planner.md'),
      [
        '---',
        'name: planner',
        'title: 기획자 (프로젝트 로컬)',
        'mode: role-thread',
        'model: custom-model',
        'skills:',
        '  - grill-with-docs',
        '  - to-spec',
        '  - to-tickets',
        '---',
        '',
        '## 역할',
        '로컬 기획자',
      ].join('\n'),
      'utf8',
    );
    fs.writeFileSync(
      path.join(globalRoot, 'personas', 'reviewer.md'),
      [
        '---',
        'name: reviewer',
        'title: 검토자',
        'mode: role-thread',
        'skills:',
        '  - code-review',
        '---',
        '',
        '## 역할',
        '검토자',
      ].join('\n'),
      'utf8',
    );

    const registry = loadRegistry({ bundledRoot: null, globalRoot, projectRoot, skillDirs: [] });

    assert.equal(registry.personas.size, 2);
    const planner = registry.personas.get('planner');
    assert.equal(planner.title, '기획자 (프로젝트 로컬)');
    assert.equal(planner.source, 'project');
    assert.equal(planner.model, 'custom-model');
    assert.deepEqual(planner.skills, ['grill-with-docs', 'to-spec', 'to-tickets']);

    const reviewer = registry.personas.get('reviewer');
    assert.equal(reviewer.title, '검토자');
    assert.equal(reviewer.source, 'global');
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('validateRegistry detects missing skills and invalid persona references in presets', () => {
  const { root, globalRoot, projectRoot } = makeTempWorkspace();
  const skillRoot = path.join(root, 'skills');
  fs.mkdirSync(path.join(skillRoot, 'tdd'), { recursive: true });
  fs.writeFileSync(path.join(skillRoot, 'tdd', 'SKILL.md'), '# tdd', 'utf8');
  fs.mkdirSync(path.join(skillRoot, '.disabled', 'ghost-skill'), { recursive: true });
  fs.writeFileSync(path.join(skillRoot, '.disabled', 'ghost-skill', 'SKILL.md'), '# ghost', 'utf8');

  try {
    fs.writeFileSync(
      path.join(globalRoot, 'personas', 'builder.md'),
      [
        '---',
        'name: builder',
        'title: 개발자',
        'mode: hybrid',
        'skills:',
        '  - tdd',
        '  - ghost-skill',
        '---',
        '',
        '## 역할',
        '구현 담당',
      ].join('\n'),
      'utf8',
    );
    fs.writeFileSync(
      path.join(globalRoot, 'presets', 'custom-flow.md'),
      [
        '---',
        'name: custom-flow',
        'title: 커스텀 흐름',
        'fit_for:',
        '  - feature',
        'avoid_when:',
        '  - trivial-fix',
        'steps:',
        '  - persona: builder',
        '    skills: [tdd]',
        '    context: fresh-per-ticket',
        '  - persona: nonexistent-role',
        '    skills: [missing-step-skill]',
        '    context: continuous',
        '---',
        '',
        '단계 설명',
      ].join('\n'),
      'utf8',
    );

    const registry = loadRegistry({
      bundledRoot: null,
      globalRoot,
      projectRoot,
      skillDirs: [skillRoot],
    });
    const result = validateRegistry(registry);

    assert.equal(result.ok, false);
    assert.ok(
      result.errors.some((e) => e.code === 'UNKNOWN_PERSONA' && e.message.includes('nonexistent-role')),
      'should report unknown persona referenced by preset',
    );
    assert.ok(
      result.warnings.some((w) => w.code === 'MISSING_SKILL' && w.skill === 'ghost-skill'),
      'should warn when persona skill is not installed (ignoring .disabled)',
    );
    assert.ok(
      result.warnings.some((w) => w.code === 'MISSING_SKILL' && w.skill === 'missing-step-skill'),
      'should warn when preset step skill is not installed',
    );
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('checkSessionFit flags preset-task mismatch, parallel write conflict, context hygiene, redundant triage, and unavailable model', () => {
  const { root, globalRoot, projectRoot } = makeTempWorkspace();
  const skillRoot = path.join(root, 'skills');
  for (const name of ['diagnosing-bugs', 'code-review', 'retro', 'wayfinder', 'to-spec', 'to-tickets', 'implement-spec', 'tdd']) {
    fs.mkdirSync(path.join(skillRoot, name), { recursive: true });
    fs.writeFileSync(path.join(skillRoot, name, 'SKILL.md'), `# ${name}`, 'utf8');
  }

  try {
    fs.writeFileSync(
      path.join(globalRoot, 'personas', 'builder.md'),
      [
        '---',
        'name: builder',
        'title: 개발자',
        'mode: hybrid',
        'model: unsupported-model-x',
        'skills:',
        '  - diagnosing-bugs',
        '  - tdd',
        '---',
        '## 역할',
        '개발자',
      ].join('\n'),
      'utf8',
    );
    fs.writeFileSync(
      path.join(globalRoot, 'presets', 'bugfix.md'),
      [
        '---',
        'name: bugfix',
        'title: 버그 수정',
        'fit_for:',
        '  - bug',
        '  - regression',
        'avoid_when:',
        '  - new-feature',
        '  - unclear-large-task',
        'steps:',
        '  - persona: builder',
        '    skills: [diagnosing-bugs]',
        '    context: fresh',
        '---',
        '버그 수정 흐름',
      ].join('\n'),
      'utf8',
    );
    fs.writeFileSync(
      path.join(globalRoot, 'presets', 'wayfinder.md'),
      [
        '---',
        'name: wayfinder',
        'title: 대형 과제 탐색',
        'fit_for:',
        '  - unclear-large-task',
        '  - architecture-change',
        'avoid_when:',
        '  - bug',
        '  - trivial-fix',
        'steps:',
        '  - persona: builder',
        '    skills: [implement-spec, tdd]',
        '    context: fresh-per-ticket',
        '---',
        '대형 과제 흐름',
      ].join('\n'),
      'utf8',
    );

    const registry = loadRegistry({ bundledRoot: null, globalRoot, projectRoot, skillDirs: [skillRoot] });

    const bugWithWayfinder = checkSessionFit({
      registry,
      presetName: 'wayfinder',
      taskType: 'bug',
      parallelWriteCount: 2,
      isolatedWorktrees: false,
      singleThreadMultiTicket: true,
      splitPlanningContext: true,
      runTriageAfterToTickets: true,
      availableModels: ['gpt-5', 'gemini-pro'],
    });

    const codes = bugWithWayfinder.warnings.map((w) => w.code);
    assert.ok(codes.includes('PRESET_TASK_MISMATCH'), 'should warn when wayfinder is chosen for a simple bug');
    assert.ok(codes.includes('PARALLEL_WRITE_CONFLICT'), 'should warn on parallel writes without worktree isolation');
    assert.ok(codes.includes('CONTEXT_HYGIENE_MULTI_TICKET'), 'should warn on multi-ticket single thread');
    assert.ok(codes.includes('CONTEXT_HYGIENE_SPLIT_PLANNING'), 'should warn on splitting planning context');
    assert.ok(codes.includes('REDUNDANT_TRIAGE'), 'should warn on running triage after to-tickets');
    assert.ok(codes.includes('UNAVAILABLE_MODEL'), 'should warn when persona model is not available');
    for (const warning of bugWithWayfinder.warnings) {
      assert.ok(warning.message.length > 0 && warning.recommendation.length > 0);
    }

    const cleanBugfix = checkSessionFit({
      registry,
      presetName: 'bugfix',
      taskType: 'bug',
      parallelWriteCount: 1,
      isolatedWorktrees: false,
      availableModels: ['unsupported-model-x'],
    });
    assert.equal(cleanBugfix.warnings.length, 0);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('initSessionManifest creates session folder, artifacts dir, and session.md with GLOSSARY terms', () => {
  const { root } = makeTempWorkspace();
  const repoRoot = path.join(root, 'repo');
  fs.mkdirSync(repoRoot, { recursive: true });

  try {
    const result = initSessionManifest({
      repoRoot,
      sessionName: 'auth-upgrade',
      goal: '로그인 보안 강화',
      presetName: 'idea-to-ship',
      roles: ['planner', 'builder', 'reviewer'],
    });

    assert.ok(fs.existsSync(result.manifestPath));
    assert.ok(fs.existsSync(result.artifactsDir));
    const content = fs.readFileSync(result.manifestPath, 'utf8');
    assert.ok(content.includes('로그인 보안 강화'));
    assert.ok(content.includes('idea-to-ship'));
    assert.ok(content.includes('참여 역할 스레드'));
    assert.ok(content.includes('확인 지점'));
    assert.ok(content.includes('planner'));
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('repository default personas and Matt Pocock presets pass validation without errors', () => {
  const registry = loadRegistry({
    globalRoot: REPO_ROOT,
    projectRoot: path.join(REPO_ROOT, '.nonexistent-project-agents'),
  });
  const result = validateRegistry(registry);

  assert.equal(result.ok, true, `unexpected errors: ${JSON.stringify(result.errors)}`);
  assert.equal(result.warnings.length, 0, `unexpected warnings: ${JSON.stringify(result.warnings)}`);
  assert.deepEqual([...registry.personas.keys()].sort(), ['architect', 'builder', 'planner', 'reviewer']);
  assert.deepEqual([...registry.presets.keys()].sort(), ['bugfix', 'idea-to-ship', 'wayfinder']);

  // Blank provider/model in default personas must NOT trigger false UNAVAILABLE_MODEL / UNAVAILABLE_PROVIDER warnings
  const cleanCheck = checkSessionFit({
    registry,
    presetName: 'idea-to-ship',
    taskType: 'new-feature',
    availableModels: ['gemini-pro'],
    availableProviders: ['antigravity'],
  });
  assert.equal(cleanCheck.warnings.length, 0, `unexpected warnings: ${JSON.stringify(cleanCheck.warnings)}`);

  const mismatch = checkSessionFit({
    registry,
    presetName: 'wayfinder',
    taskType: 'bug',
  });
  assert.ok(mismatch.warnings.some((w) => w.code === 'PRESET_TASK_MISMATCH'));
});

test('inline comments, unavailable provider, and duplicate missing-skill deduplication work cleanly', () => {
  const { root, globalRoot, projectRoot } = makeTempWorkspace();
  try {
    fs.writeFileSync(
      path.join(globalRoot, 'personas', 'ui-designer.md'),
      [
        '---',
        'name: ui-designer',
        'title: UI 디자이너',
        'mode: role-thread        # role-thread | delegated-task | hybrid',
        'provider: custom-cloud   # 선택',
        'model:                   # 비우면 기본 상속',
        'skills:',
        '  - missing-shared-skill',
        '---',
        '## 역할',
        'UI 설계',
      ].join('\n'),
      'utf8',
    );
    fs.writeFileSync(
      path.join(globalRoot, 'presets', 'ui-flow.md'),
      [
        '---',
        'name: ui-flow',
        'title: UI 흐름',
        'fit_for: [ui-feature]',
        'avoid_when: [backend-only]',
        'steps:',
        '  - persona: ui-designer',
        '    skills: [missing-shared-skill]',
        '    context: continuous',
        '---',
        '흐름',
      ].join('\n'),
      'utf8',
    );

    const registry = loadRegistry({ bundledRoot: null, globalRoot, projectRoot, skillDirs: [] });
    const validation = validateRegistry(registry);
    assert.equal(validation.ok, true, `unexpected errors: ${JSON.stringify(validation.errors)}`);
    assert.equal(registry.personas.get('ui-designer').mode, 'role-thread');
    assert.equal(registry.personas.get('ui-designer').model, null);

    const fit = checkSessionFit({
      registry,
      presetName: 'ui-flow',
      taskType: 'ui-feature',
      availableModels: ['gpt-5'],
      availableProviders: ['antigravity'],
    });
    assert.ok(fit.warnings.some((w) => w.code === 'UNAVAILABLE_PROVIDER' && w.provider === 'custom-cloud'));
    assert.ok(!fit.warnings.some((w) => w.code === 'UNAVAILABLE_MODEL'));
    const missingSkillWarnings = fit.warnings.filter((w) => w.code === 'MISSING_SKILL');
    assert.equal(missingSkillWarnings.length, 1, 'should deduplicate identical missing skill across step and persona');
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('E2E CLI: project-local custom persona and preset override global definitions and emit expected warnings', async () => {
  const { execFileSync } = await import('node:child_process');
  const { root, globalRoot, projectRoot } = makeTempWorkspace();
  const repoRoot = REPO_ROOT;
  const cliPath = path.join(repoRoot, 'scripts', 'project-session-validator.mjs');

  // Copy real global personas & presets into temp globalRoot
  for (const dir of ['personas', 'presets']) {
    for (const file of fs.readdirSync(path.join(repoRoot, dir))) {
      fs.copyFileSync(path.join(repoRoot, dir, file), path.join(globalRoot, dir, file));
    }
  }

  try {
    // 1. Add project-local custom persona with one real skill + one nonexistent skill
    fs.writeFileSync(
      path.join(projectRoot, 'personas', 'ui-designer.md'),
      [
        '---',
        'name: ui-designer',
        'title: UI 디자이너',
        'mode: role-thread',
        'skills:',
        '  - frontend-design',
        '  - nonexistent-design-skill',
        '---',
        '## 역할',
        '화면 설계 담당',
      ].join('\n'),
      'utf8',
    );
    // 2. Override global bugfix preset in project-local and add custom ui-feature preset
    fs.writeFileSync(
      path.join(projectRoot, 'presets', 'bugfix.md'),
      [
        '---',
        'name: bugfix',
        'title: 프로젝트 전용 버그 수정',
        'fit_for:',
        '  - bug',
        'avoid_when:',
        '  - new-feature',
        'steps:',
        '  - persona: builder',
        '    skills: [diagnosing-bugs]',
        '    context: fresh',
        '---',
        '로컬 덮어쓰기 프리셋',
      ].join('\n'),
      'utf8',
    );
    fs.writeFileSync(
      path.join(projectRoot, 'presets', 'ui-feature.md'),
      [
        '---',
        'name: ui-feature',
        'title: UI 기능 제작',
        'fit_for:',
        '  - ui-feature',
        'avoid_when:',
        '  - backend-only',
        'steps:',
        '  - persona: ui-designer',
        '    skills: [frontend-design]',
        '    context: continuous',
        '  - persona: builder',
        '    skills: [implement, tdd]',
        '    context: fresh-per-ticket',
        '---',
        'UI 기능 흐름',
      ].join('\n'),
      'utf8',
    );

    const validateOut = JSON.parse(
      execFileSync('node', [cliPath, 'validate', '--global-root', globalRoot, '--project-root', projectRoot], {
        encoding: 'utf8',
      }),
    );

    assert.equal(validateOut.ok, true);
    assert.ok(validateOut.personas.some((p) => p.name === 'ui-designer' && p.source === 'project'));
    assert.ok(
      validateOut.presets.some(
        (p) => p.name === 'bugfix' && p.source === 'project' && p.title === '프로젝트 전용 버그 수정',
      ),
    );
    assert.ok(validateOut.presets.some((p) => p.name === 'ui-feature' && p.source === 'project'));
    assert.ok(
      validateOut.warnings.some((w) => w.code === 'MISSING_SKILL' && w.skill === 'nonexistent-design-skill'),
    );

    const checkOut = JSON.parse(
      execFileSync(
        'node',
        [
          cliPath,
          'check',
          '--global-root',
          globalRoot,
          '--project-root',
          projectRoot,
          '--preset',
          'ui-feature',
          '--task-type',
          'backend-only',
        ],
        { encoding: 'utf8' },
      ),
    );
    assert.equal(checkOut.ok, true);
    assert.ok(checkOut.warnings.some((w) => w.code === 'PRESET_TASK_MISMATCH'));
    assert.ok(checkOut.warnings.some((w) => w.code === 'MISSING_SKILL' && w.skill === 'nonexistent-design-skill'));

    const sessionOut = JSON.parse(
      execFileSync(
        'node',
        [
          cliPath,
          'init-session',
          '--repo-root',
          root,
          '--session',
          'ui-polish',
          '--goal',
          '대시보드 화면 개선',
          '--preset',
          'ui-feature',
          '--roles',
          'ui-designer,builder',
        ],
        { encoding: 'utf8' },
      ),
    );
    assert.equal(sessionOut.ok, true);
    assert.ok(fs.existsSync(sessionOut.manifestPath));
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('loadRegistry applies 3-tier precedence: bundled -> global -> project', () => {
  const { root, globalRoot, projectRoot } = makeTempWorkspace();
  const bundledRoot = path.join(root, 'bundled');
  fs.mkdirSync(path.join(bundledRoot, 'personas'), { recursive: true });
  fs.mkdirSync(path.join(bundledRoot, 'presets'), { recursive: true });

  try {
    // Bundled layer: planner, builder, reviewer + idea-to-ship, bugfix
    fs.writeFileSync(
      path.join(bundledRoot, 'personas', 'planner.md'),
      ['---', 'name: planner', 'title: 기획자 (번들)', 'mode: role-thread', 'skills: [to-spec]', '---', '번들'].join('\n'),
      'utf8',
    );
    fs.writeFileSync(
      path.join(bundledRoot, 'personas', 'builder.md'),
      ['---', 'name: builder', 'title: 개발자 (번들)', 'mode: hybrid', 'skills: [tdd]', '---', '번들'].join('\n'),
      'utf8',
    );
    fs.writeFileSync(
      path.join(bundledRoot, 'personas', 'reviewer.md'),
      ['---', 'name: reviewer', 'title: 검토자 (번들)', 'mode: role-thread', 'skills: [code-review]', '---', '번들'].join('\n'),
      'utf8',
    );
    fs.writeFileSync(
      path.join(bundledRoot, 'presets', 'bugfix.md'),
      [
        '---',
        'name: bugfix',
        'title: 버그 수정 (번들)',
        'fit_for: [bug]',
        'avoid_when: [new-feature]',
        'steps:',
        '  - persona: builder',
        '    skills: [tdd]',
        '---',
        '번들',
      ].join('\n'),
      'utf8',
    );

    // Global layer overrides planner & bugfix
    fs.writeFileSync(
      path.join(globalRoot, 'personas', 'planner.md'),
      ['---', 'name: planner', 'title: 기획자 (전역)', 'mode: role-thread', 'skills: [to-spec]', '---', '전역'].join('\n'),
      'utf8',
    );
    fs.writeFileSync(
      path.join(globalRoot, 'personas', 'builder.md'),
      ['---', 'name: builder', 'title: 개발자 (전역)', 'mode: hybrid', 'skills: [tdd]', '---', '전역'].join('\n'),
      'utf8',
    );
    fs.writeFileSync(
      path.join(globalRoot, 'presets', 'bugfix.md'),
      [
        '---',
        'name: bugfix',
        'title: 버그 수정 (전역)',
        'fit_for: [bug]',
        'avoid_when: [new-feature]',
        'steps:',
        '  - persona: builder',
        '    skills: [tdd]',
        '---',
        '전역',
      ].join('\n'),
      'utf8',
    );

    // Project layer overrides builder
    fs.writeFileSync(
      path.join(projectRoot, 'personas', 'builder.md'),
      ['---', 'name: builder', 'title: 개발자 (프로젝트)', 'mode: hybrid', 'skills: [tdd]', '---', '프로젝트'].join('\n'),
      'utf8',
    );

    const registry = loadRegistry({ bundledRoot, globalRoot, projectRoot, skillDirs: [] });

    assert.equal(registry.personas.get('reviewer').source, 'bundled');
    assert.equal(registry.personas.get('reviewer').title, '검토자 (번들)');
    assert.equal(registry.personas.get('planner').source, 'global');
    assert.equal(registry.personas.get('planner').title, '기획자 (전역)');
    assert.equal(registry.personas.get('builder').source, 'project');
    assert.equal(registry.personas.get('builder').title, '개발자 (프로젝트)');

    assert.equal(registry.presets.get('bugfix').source, 'global');
    assert.equal(registry.presets.get('bugfix').title, '버그 수정 (전역)');
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('loadRegistry loads bundled defaults when global ~/.agents/personas and project dirs are empty', () => {
  const { root, globalRoot, projectRoot } = makeTempWorkspace();
  try {
    const registry = loadRegistry({ globalRoot, projectRoot });
    assert.deepEqual([...registry.personas.keys()].sort(), ['architect', 'builder', 'planner', 'reviewer']);
    assert.deepEqual([...registry.presets.keys()].sort(), ['bugfix', 'idea-to-ship', 'wayfinder']);
    for (const persona of registry.personas.values()) {
      assert.equal(persona.source, 'bundled');
    }
    for (const preset of registry.presets.values()) {
      assert.equal(preset.source, 'bundled');
    }
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
