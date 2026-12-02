import { copyFileSync, mkdirSync, readdirSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const globalAgentsDir = join(homedir(), ".agents");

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

function copyChecked(src, dest) {
  mkdirSync(dirname(dest), { recursive: true });
  copyFileSync(src, dest);
  return { src, dest };
}

const copied = [];

// 1. Keep skill-bundled validator, personas, and presets synced with repo root
copied.push(
  copyChecked(
    join(repoRoot, "scripts", "project-session-validator.mjs"),
    join(repoRoot, "skills", "project-session", "scripts", "project-session-validator.mjs"),
  ),
);

const bundleDirs = [
  ["personas", join(repoRoot, "skills", "project-session", "personas")],
  ["presets", join(repoRoot, "skills", "project-session", "presets")],
];

for (const [relSrcDir, destDir] of bundleDirs) {
  const absSrcDir = join(repoRoot, relSrcDir);
  for (const srcFile of walkFiles(absSrcDir)) {
    const rel = relative(absSrcDir, srcFile);
    copied.push(copyChecked(srcFile, join(destDir, rel)));
  }
}

// 2. Mirror personas, presets, and skills/project-session to ~/.agents/
const mirrorDirs = [
  ["personas", join(globalAgentsDir, "personas")],
  ["presets", join(globalAgentsDir, "presets")],
  [join("skills", "project-session"), join(globalAgentsDir, "skills", "project-session")],
];

for (const [relSrcDir, destDir] of mirrorDirs) {
  const absSrcDir = join(repoRoot, relSrcDir);
  for (const srcFile of walkFiles(absSrcDir)) {
    const rel = relative(absSrcDir, srcFile);
    copied.push(copyChecked(srcFile, join(destDir, rel)));
  }
}

console.log(`Synced ${copied.length} file(s) to skill bundle and ${globalAgentsDir}.`);
