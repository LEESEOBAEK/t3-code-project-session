import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const globalAgentsDir = join(homedir(), ".agents");

function sha256(filePath) {
  return createHash("sha256").update(readFileSync(filePath)).digest("hex");
}

function walkFiles(dir) {
  const results = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      results.push(...walkFiles(full));
    } else {
      results.push(full);
    }
  }
  return results;
}

function fail(message) {
  console.error(`CHECK FAILED: ${message}`);
  process.exit(1);
}

// 1. Run unit tests
const testRun = spawnSync(process.execPath, ["--test", "tests/validator.test.mjs"], {
  cwd: repoRoot,
  stdio: "inherit",
});
if (testRun.status !== 0) {
  fail("validator unit tests failed.");
}

// 2. Run registry validator against live environment
const validateRun = spawnSync(process.execPath, ["scripts/project-session-validator.mjs"], {
  cwd: repoRoot,
  encoding: "utf8",
});
if (validateRun.status !== 0) {
  console.error(validateRun.stderr || validateRun.stdout);
  fail("project-session-validator exited non-zero.");
}
const report = JSON.parse(validateRun.stdout);
if (!report.ok || report.errors.length > 0 || report.warnings.length > 0) {
  console.error(JSON.stringify({ errors: report.errors, warnings: report.warnings }, null, 2));
  fail("registry validation reported errors or warnings.");
}

// 3. Check SHA-256 sync parity (repo <-> skill bundle <-> ~/.agents/)
const pairs = [
  [
    join(repoRoot, "scripts", "project-session-validator.mjs"),
    join(repoRoot, "skills", "project-session", "scripts", "project-session-validator.mjs"),
  ],
];

const mirrorDirs = [
  ["personas", join(repoRoot, "skills", "project-session", "personas")],
  ["presets", join(repoRoot, "skills", "project-session", "presets")],
  ["personas", join(globalAgentsDir, "personas")],
  ["presets", join(globalAgentsDir, "presets")],
  [join("skills", "project-session"), join(globalAgentsDir, "skills", "project-session")],
];

for (const [relSrcDir, destDir] of mirrorDirs) {
  const absSrcDir = join(repoRoot, relSrcDir);
  for (const srcFile of walkFiles(absSrcDir)) {
    const rel = relative(absSrcDir, srcFile);
    pairs.push([srcFile, join(destDir, rel)]);
  }
}

const mismatches = [];
for (const [src, dest] of pairs) {
  if (!existsSync(dest)) {
    mismatches.push(`MISSING: ${dest} (source: ${relative(repoRoot, src)})`);
  } else if (sha256(src) !== sha256(dest)) {
    mismatches.push(`DRIFT: ${relative(repoRoot, src)} != ${dest}`);
  }
}

if (mismatches.length > 0) {
  for (const m of mismatches) console.error(m);
  fail("repo and ~/.agents/ are out of sync. Run `npm run sync` to fix.");
}

console.log(
  `ALL CHECKS PASSED: tests ok, ${report.personas.length} personas, ${report.presets.length} presets, ${pairs.length} mirrored files in sync.`,
);
