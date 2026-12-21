#!/usr/bin/env node
// Usage: node scripts/sync-mattpocock.mjs [vX.Y.Z | latest], a release of mattpocock/skills; default the one skills/mattpocock/VERSION pins.

import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const CATEGORIES = ["engineering", "productivity"];

const REPLACED = {
  pr: "mr",
  "setup-matt-pocock-skills": "setup-skills",
  triage: "playbook",
};

// A `from` his release no longer has fails the sync before anything is written: his wording moved, so the rewrite needs a fresh look.
const REWRITES = [
  {
    file: "*",
    from: "`/setup-matt-pocock-skills`",
    to: "`/setup-skills`",
    why: "points at `/setup-skills`, which writes the files his setup did",
  },
  {
    file: "engineering/to-spec/SKILL.md",
    from: "Apply the `ready-for-agent` triage label - no need for additional triage.",
    to: "Label it as `docs/agents/triage-labels.md` says.",
    why: "labels the spec from `docs/agents/triage-labels.md`, not with his `ready-for-agent`",
  },
  {
    file: "engineering/to-tickets/SKILL.md",
    from: "Apply the `ready-for-agent` triage label unless instructed otherwise;",
    to: "Label each as `docs/agents/triage-labels.md` says;",
    why: "labels the tickets from `docs/agents/triage-labels.md`, not with his `ready-for-agent`",
  },
  {
    file: "engineering/ask-matt/SKILL.md",
    from: "**`/pr`**",
    to: "**`/mr`**",
    why: "sends a PR's description to `/mr`",
  },
  {
    file: "engineering/ask-matt/SKILL.md",
    from: "- **Bugs and requests piling up** → **`/triage`**. It moves issues through triage roles and produces agent-ready issues, which **`/implement`** later picks up.\n\n  Triage is only for issues **you didn't create**: bug reports, incoming feature requests, anything that arrives raw. Tickets that `/to-tickets` produced are already agent-ready, so **don't triage them**.\n\n",
    to: "",
    why: "drops the `/triage` on-ramp",
  },
  {
    file: "engineering/ask-matt/SKILL.md",
    from: "and `/triage`, `/wayfinder` and `/improve-codebase-architecture` all run it internally",
    to: "and `/wayfinder` and `/improve-codebase-architecture` both run it internally",
    why: "drops `/triage` from the skills that run `/grilling`",
  },
];

const UPSTREAM = "https://github.com/mattpocock/skills.git";
const RELEASE = /^v\d+\.\d+\.\d+$/;

const repo = join(dirname(fileURLToPath(import.meta.url)), "..");
const dest = join(repo, "skills", "mattpocock");
const skillsDir = join(dest, "skills");
const versionPath = join(dest, "VERSION");
const manifestPath = join(repo, ".claude-plugin", "plugin.json");

const latestRelease = () =>
  execFileSync("git", ["ls-remote", "--tags", "--refs", UPSTREAM, "v*"], { encoding: "utf8" })
    .split("\n")
    .map((line) => line.split("refs/tags/")[1] ?? "")
    .filter((tag) => RELEASE.test(tag))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
    .at(-1);

const wanted = process.argv[2] ?? (existsSync(versionPath) ? readFileSync(versionPath, "utf8").trim() : "latest");
const tag = wanted === "latest" ? latestRelease() : wanted;
if (!RELEASE.test(tag ?? "")) throw new Error(`${wanted} is not a release of mattpocock/skills: give vX.Y.Z or latest`);

const src = mkdtempSync(join(tmpdir(), "mattpocock-skills-"));
const git = (...args) => execFileSync("git", ["-C", src, ...args], { encoding: "utf8" }).trim();
try {
  git("init", "-q");
  git("fetch", "-q", "--depth", "1", UPSTREAM, `refs/tags/${tag}`);
  git("checkout", "-q", "FETCH_HEAD");
  const sha = git("rev-parse", "HEAD");

  const plugin = JSON.parse(readFileSync(join(src, ".claude-plugin", "plugin.json"), "utf8"));
  if (`v${plugin.version}` !== tag) console.warn(`warning: ${tag}'s plugin.json says version ${plugin.version}`);
  const kept = CATEGORIES.flatMap((category) =>
    readdirSync(join(src, "skills", category), { withFileTypes: true })
      .filter((d) => d.isDirectory() && existsSync(join(src, "skills", category, d.name, "SKILL.md")) && !(d.name in REPLACED))
      .map((d) => `skills/${category}/${d.name}`),
  ).sort();
  const names = kept.map((p) => basename(p));
  if (new Set(names).size !== names.length) throw new Error(`two categories hold a skill of one name: ${names.sort().join(", ")}`);

  const guideOf = (path) => `${path.replace(/^skills\//, "docs/")}.md`;

  const subdirs = (dir) => (existsSync(dir) ? readdirSync(dir, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name) : []);
  const had = subdirs(skillsDir).flatMap((category) => subdirs(join(skillsDir, category)));
  const gone = had.filter((name) => !(name in REPLACED) && !names.includes(name));
  if (gone.length) throw new Error(`${tag} drops ${gone.join(", ")}: stay on the release VERSION pins, or delete skills/mattpocock/skills/<category>/<name> to let one go`);

  const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? walk(join(dir, d.name)) : [join(dir, d.name)]));
  for (const { file, from, to } of REWRITES) {
    const paths = file === "*" ? kept.flatMap((p) => walk(join(src, p))).filter((p) => p.endsWith(".md")) : [join(src, "skills", file)];
    const hits = paths.filter((path) => existsSync(path) && readFileSync(path, "utf8").includes(from));
    if (!hits.length) throw new Error(`${tag}: ${file} no longer holds ${JSON.stringify(from)}: update or drop that entry of REWRITES`);
    for (const path of hits) writeFileSync(path, readFileSync(path, "utf8").replaceAll(from, to));
  }

  rmSync(dest, { recursive: true, force: true });
  for (const path of kept) {
    cpSync(join(src, path), join(dest, path), { recursive: true, errorOnExist: true, force: false });
    if (existsSync(join(src, guideOf(path)))) cpSync(join(src, guideOf(path)), join(dest, guideOf(path)));
  }
  cpSync(join(src, "LICENSE"), join(dest, "LICENSE"));
  writeFileSync(versionPath, `${tag}\n`);

  const byReplacer = Object.entries(REPLACED).reduce((acc, [his, ours]) => ({ ...acc, [ours]: [...(acc[ours] ?? []), his] }), {});
  const leftOut = Object.entries(byReplacer)
    .map(([ours, his]) => `${his.map((n) => `\`${n}\``).join(" and ")} by \`${ours}\``)
    .join("; ");
  writeFileSync(
    join(dest, "README.md"),
    `# Matt Pocock's skills ${tag}

Copied from [mattpocock/skills ${tag}](https://github.com/mattpocock/skills/tree/${tag}), commit \`${sha.slice(0, 12)}\`, by \`scripts/sync-mattpocock.mjs\`, under his [LICENSE](LICENSE) (MIT). [VERSION](VERSION) pins the release: \`npm run sync:mattpocock\` copies it again, \`-- <vX.Y.Z>\` or \`-- latest\` moves the pin. Don't edit them here: the next sync overwrites every file.

Every skill in his ${CATEGORIES.join(" and ")} folders, except the ones a skill of this repo replaces: ${leftOut}. The skills are in \`skills/\`; each one's guide, in \`docs/\` as in his repo, says what it does and when to reach for it, and no skill reads them.

The guides are his word for word. In the skills, the sync's \`REWRITES\` change what would send an agent to a skill this repo replaces:

${REWRITES.map(({ file, why }) => `- ${file === "*" ? "every skill" : `[${file.split("/")[1]}](skills/${file})`}: ${why}`).join("\n")}
${CATEGORIES.map(
  (category) =>
    `\n## ${category}\n\n${kept
      .filter((p) => p.startsWith(`skills/${category}/`))
      .map((p) => `- [${basename(p)}](${p}/SKILL.md)${existsSync(join(dest, guideOf(p))) ? `: [guide](${guideOf(p)})` : ""}`)
      .join("\n")}\n`,
).join("")}`,
  );

  const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
  manifest.skills = [
    ...manifest.skills.filter((p) => !p.startsWith("./skills/mattpocock/")),
    ...kept.map((p) => `./skills/mattpocock/${p}`),
  ];
  writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);

  console.log(`${kept.length} skills from mattpocock/skills ${tag} (${sha.slice(0, 12)}); replaced: ${Object.keys(REPLACED).join(", ")}`);
} finally {
  rmSync(src, { recursive: true, force: true });
}
