import { createRequire as __paqadCreateRequire } from 'module'; const require = __paqadCreateRequire(import.meta.url);
import {
  validateStageEvidenceRow
} from "./chunk-74M6HLO2.js";
import {
  execaSync
} from "./chunk-X4FRGXZ2.js";
import {
  FileLockLostError,
  FileLockTimeoutError,
  withOwnedFileLockSync
} from "./chunk-EWSUQW5Z.js";
import {
  changeOwnTickets,
  computeCommitSplit
} from "./chunk-DJHCSAW2.js";
import {
  BACKSTOP_WRITER,
  ORCHESTRATOR_AGENT,
  adoptableInFlightOnBranch,
  augmentWithBundleArtifacts,
  foldRowsWithKey,
  heldInFlightOnBranch,
  isBundleClosed,
  isBundleMaterialized,
  isFeatureFinished,
  isKnownStage,
  listFeatureDirs,
  readChangeConstants,
  readFeatureRecord,
  reconcileSessionControl,
  seedFeatureRecord,
  updateFeatureRecord
} from "./chunk-RZDCS56V.js";
import {
  STAGE_EVIDENCE_DOC_TYPE,
  STAGE_EVIDENCE_SCHEMA_VERSION,
  UNTITLED_FEATURE_TITLE,
  buildDocumentEnvelope,
  mintFeatureDirName,
  stampBundleRow
} from "./chunk-LVBP7V3I.js";
import {
  forkBranchOf,
  readGitState
} from "./chunk-IIA7LV3W.js";
import {
  readUnitFile
} from "./chunk-QUAFYZKS.js";
import {
  resolveSessionId
} from "./chunk-DBYPXUR6.js";
import {
  markDone,
  readSessionControl,
  resumeFeature,
  setActiveFeature
} from "./chunk-RI6GLZML.js";
import {
  featureChangeKey,
  featureDir,
  featureFilePath,
  parseFeatureDirName
} from "./chunk-67Y3GIWC.js";
import {
  dirname,
  join
} from "./chunk-CHKUF7O2.js";
import {
  PATHS
} from "./chunk-7Q6EAGLN.js";
import {
  init_esm_shims
} from "./chunk-ALT4ZLQ4.js";

// src/feature-evidence/stage-ledger.ts
init_esm_shims();
import { readFileSync as readFileSync5 } from "fs";
import { join as join5 } from "path";

// src/stage-evidence/checkpoint.ts
init_esm_shims();
import {
  appendFileSync,
  chmodSync,
  copyFileSync,
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  statSync,
  utimesSync
} from "fs";
import { tmpdir } from "os";
var CHECKPOINT_REF_ROOT = "refs/paqad/checkpoints";
var CHECKPOINT_MAX_UNTRACKED_BYTES = 50 * 1024 * 1024;
var CHECKPOINT_BUDGET_MS = 500;
var CHECKPOINT_DEADLINE_MS = 5e3;
var CHANGE_ULID_RE = /^[0-7][0-9A-HJKMNP-TV-Z]{25}$/;
var COMMIT_RE = /^[0-9a-f]{40}(?:[0-9a-f]{24})?$/;
var IN_PROGRESS_MARKERS = [
  "MERGE_HEAD",
  "rebase-merge",
  "rebase-apply",
  "CHERRY_PICK_HEAD",
  "REVERT_HEAD"
];
var IDENTITY_ENV = {
  GIT_AUTHOR_NAME: "paqad",
  GIT_AUTHOR_EMAIL: "paqad@localhost",
  GIT_COMMITTER_NAME: "paqad",
  GIT_COMMITTER_EMAIL: "paqad@localhost"
};
function runGit(cwd, args, options) {
  try {
    const result = execaSync("git", ["-c", "gc.auto=0", ...args], {
      cwd,
      reject: false,
      timeout: Math.max(1, options.timeout),
      windowsHide: true,
      stripFinalNewline: false,
      env: { GIT_OPTIONAL_LOCKS: "0", GIT_TERMINAL_PROMPT: "0", ...options.env },
      ...options.input === void 0 ? { stdin: "ignore" } : { input: options.input }
    });
    return {
      ok: result.exitCode === 0 && result.timedOut !== true,
      stdout: result.stdout,
      stderr: result.stderr,
      timedOut: result.timedOut === true
    };
  } catch (error) {
    return {
      ok: false,
      stdout: "",
      stderr: error instanceof Error ? error.message : String(error),
      timedOut: false
    };
  }
}
function checkpointRefName(change, stage) {
  return `${CHECKPOINT_REF_ROOT}/${change}/${stage}`;
}
function isValidChangeUlid(change) {
  return CHANGE_ULID_RE.test(change);
}
function parseCheckpointRef(ref) {
  const parts = ref.split("/");
  if (parts.length !== 5 || `${parts[0]}/${parts[1]}/${parts[2]}` !== CHECKPOINT_REF_ROOT) {
    return null;
  }
  const change = parts[3];
  const stage = parts[4];
  return isValidChangeUlid(change) && isKnownStage(stage) ? { change, stage } : null;
}
function appendCheckpointLog(projectRoot, line, now = /* @__PURE__ */ new Date()) {
  try {
    if (!existsSync(join(projectRoot, PATHS.AGENCY_DIR))) return;
    const path = join(projectRoot, PATHS.CHECKPOINT_LOG);
    mkdirSync(dirname(path), { recursive: true });
    appendFileSync(path, `${now.toISOString()} ${line}
`);
  } catch {
  }
}
function nulList(text) {
  return text.split("\0").filter((part) => part !== "");
}
function oversizedUntracked(toplevel, listed) {
  const skipped = [];
  for (const path of nulList(listed)) {
    try {
      const stat = lstatSync(join(toplevel, path));
      if (stat.isFile() && stat.size > CHECKPOINT_MAX_UNTRACKED_BYTES) skipped.push(path);
    } catch {
    }
  }
  return skipped.sort();
}
function addPathspecs(skipped) {
  return [".", ...skipped.map((path) => `:(top,exclude,literal)${path}`)].map((spec) => `${spec}\0`).join("");
}
function isDetached(gitDir) {
  return !readFileSync(join(gitDir, "HEAD"), "utf8").startsWith("ref:");
}
function blockingState(gitDir) {
  for (const marker of IN_PROGRESS_MARKERS) {
    if (existsSync(join(gitDir, marker))) {
      return { reason: "operation-in-progress", detail: `${marker} is present` };
    }
  }
  if (existsSync(join(gitDir, "index.lock"))) {
    return { reason: "index-locked", detail: "index.lock is held by another git process" };
  }
  return null;
}
function firstLine(text) {
  return text.trim().split("\n")[0];
}
function planCheckpoint(projectRoot, remaining) {
  const probe = runGit(
    projectRoot,
    ["rev-parse", "--is-inside-work-tree", "--show-toplevel", "--absolute-git-dir"],
    { timeout: remaining() }
  );
  const [inside, toplevel, gitDir] = probe.stdout.trim().split("\n");
  if (!probe.ok || inside !== "true" || !toplevel || !gitDir) {
    return { reason: "not-a-git-repo", detail: "the project is not inside a git work tree" };
  }
  const head = runGit(toplevel, ["log", "-1", "--format=%H %ct", "HEAD", "--"], {
    timeout: remaining()
  });
  const [sha, seconds] = head.stdout.trim().split(" ");
  if (!head.ok || !sha || !COMMIT_RE.test(sha) || !/^\d+$/.test(String(seconds))) {
    return { reason: "no-commits", detail: "the repository has no commit yet" };
  }
  const blocked = blockingState(gitDir);
  if (blocked) return blocked;
  return { toplevel, gitDir, head: sha, headTime: seconds, detached: isDetached(gitDir) };
}
function workTree(plan, remaining, then) {
  const scratch = mkdtempSync(join(tmpdir(), "paqad-checkpoint-"));
  try {
    chmodSync(scratch, 448);
    const index = join(scratch, "index");
    const realIndex = join(plan.gitDir, "index");
    if (existsSync(realIndex)) {
      const stamp = statSync(realIndex);
      copyFileSync(realIndex, index);
      chmodSync(index, 384);
      utimesSync(index, stamp.atime, stamp.mtime);
    }
    const step = (args, input, env = { GIT_INDEX_FILE: index }) => {
      const left = remaining();
      if (left <= 0) return null;
      return runGit(plan.toplevel, args, { timeout: left, env, input });
    };
    const listed = step(["ls-files", "-z", "--others", "--exclude-standard"]);
    if (!listed?.ok) return gitFailure(listed, "git ls-files");
    const skipped = oversizedUntracked(plan.toplevel, listed.stdout);
    const added = skipped.length === 0 ? step(["add", "-A"]) : step(
      ["add", "-A", "--pathspec-from-file=-", "--pathspec-file-nul"],
      addPathspecs(skipped)
    );
    if (!added?.ok) return gitFailure(added, "git add");
    const tree = step(["write-tree"]);
    if (!tree?.ok) return gitFailure(tree, "git write-tree");
    return then(tree.stdout.trim(), skipped, (args, env) => step(args, void 0, env));
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}
function gitFailure(call, what) {
  return call === null || call.timedOut ? { reason: "overran", detail: `${what} passed the ${CHECKPOINT_DEADLINE_MS} ms limit` } : { reason: "git-failed", detail: `${what}: ${firstLine(call.stderr) || "failed"}` };
}
function treeCommit(plan, request, remaining) {
  return workTree(plan, remaining, (tree, skipped, step) => {
    const message = `paqad checkpoint ${request.change} ${request.stage}`;
    const date = `@${plan.headTime} +0000`;
    const made = step(["commit-tree", tree, "-p", plan.head, "-m", message], {
      ...IDENTITY_ENV,
      GIT_AUTHOR_DATE: date,
      GIT_COMMITTER_DATE: date
    });
    if (!made?.ok || !COMMIT_RE.test(made.stdout.trim()))
      return gitFailure(made, "git commit-tree");
    return { commit: made.stdout.trim(), skipped };
  });
}
function diffSinceCheckpoint(projectRoot, commit, deadlineMs = CHECKPOINT_DEADLINE_MS) {
  if (!COMMIT_RE.test(commit)) return null;
  const deadline = Date.now() + deadlineMs;
  const remaining = () => deadline - Date.now();
  try {
    const probe = runGit(projectRoot, ["rev-parse", "--show-toplevel", "--absolute-git-dir"], {
      timeout: remaining()
    });
    const [toplevel, gitDir] = probe.stdout.trim().split("\n");
    if (!probe.ok || !toplevel || !gitDir) return null;
    const result = workTree({ toplevel, gitDir }, remaining, (tree) => {
      const diffed = runGit(
        toplevel,
        ["diff-tree", "-r", "-z", "--no-renames", "--name-status", commit, tree],
        { timeout: Math.max(1, remaining()) }
      );
      if (!diffed.ok) return gitFailure(diffed, "git diff-tree");
      const parts = nulList(diffed.stdout);
      const entries = [];
      for (let at = 0; at + 1 < parts.length; at += 2) {
        entries.push({ status: parts[at], path: parts[at + 1] });
      }
      return entries;
    });
    return Array.isArray(result) ? result : null;
  } catch {
    return null;
  }
}
function writeCheckpoint(projectRoot, request) {
  const clock = request.clock ?? Date.now;
  const started = clock();
  const deadline = started + (request.deadlineMs ?? CHECKPOINT_DEADLINE_MS);
  const remaining = () => deadline - clock();
  const skip = (reason, detail) => {
    const elapsed = clock() - started;
    appendCheckpointLog(
      projectRoot,
      `checkpoint ${request.change}/${request.stage}: skipped (${reason}) ${detail}; the stage end goes on`
    );
    return { written: false, reason, detail, elapsed_ms: elapsed };
  };
  if (!isValidChangeUlid(request.change) || !isKnownStage(request.stage)) {
    return skip("invalid-ref", "the change id or stage cannot name a checkpoint ref");
  }
  try {
    const plan = planCheckpoint(projectRoot, remaining);
    if ("reason" in plan) return skip(plan.reason, plan.detail);
    const made = treeCommit(plan, request, remaining);
    if ("reason" in made) return skip(made.reason, made.detail);
    const ref = checkpointRefName(request.change, request.stage);
    if (remaining() <= 0) {
      return skip("overran", `the checkpoint passed the ${CHECKPOINT_DEADLINE_MS} ms limit`);
    }
    const updated = runGit(plan.toplevel, ["update-ref", ref, made.commit], {
      timeout: remaining()
    });
    if (!updated.ok) {
      return skip(
        updated.timedOut ? "overran" : "git-failed",
        `git update-ref: ${firstLine(updated.stderr) || "failed"}`
      );
    }
    const elapsed = clock() - started;
    const notes = [];
    if (plan.detached) notes.push("HEAD is detached");
    if (made.skipped.length > 0) {
      notes.push(
        `left out ${made.skipped.length} untracked file(s) over 50 MB: ${made.skipped.join(", ")}`
      );
    }
    if (elapsed > CHECKPOINT_BUDGET_MS) {
      notes.push(`took ${elapsed} ms, over the ${CHECKPOINT_BUDGET_MS} ms budget`);
    }
    if (notes.length > 0) {
      appendCheckpointLog(
        projectRoot,
        `checkpoint ${request.change}/${request.stage}: written ${made.commit}; ${notes.join("; ")}`
      );
    }
    return {
      written: true,
      ref,
      commit: made.commit,
      skipped: made.skipped,
      detached: plan.detached,
      elapsed_ms: elapsed
    };
  } catch (error) {
    return skip("git-failed", String(error));
  }
}
function gitToplevel(projectRoot) {
  const probe = runGit(projectRoot, ["rev-parse", "--show-toplevel"], {
    timeout: CHECKPOINT_DEADLINE_MS
  });
  const toplevel = probe.stdout.trim();
  return probe.ok && toplevel !== "" ? toplevel : null;
}
function listCheckpointRefs(projectRoot, change) {
  if (change !== void 0 && !isValidChangeUlid(change)) return [];
  const toplevel = gitToplevel(projectRoot);
  if (toplevel === null) return [];
  const prefix = change === void 0 ? CHECKPOINT_REF_ROOT : `${CHECKPOINT_REF_ROOT}/${change}`;
  const listed = runGit(
    toplevel,
    ["for-each-ref", "--format=%(refname)%00%(objectname)%00%(committerdate:unix)", `${prefix}/`],
    { timeout: CHECKPOINT_DEADLINE_MS }
  );
  if (!listed.ok) return [];
  const refs = [];
  for (const line of listed.stdout.split("\n")) {
    const [ref, commit, seconds] = line.split("\0");
    if (!ref || !commit) continue;
    const parsed = parseCheckpointRef(ref);
    const committedAt = seconds ? Number(seconds) * 1e3 : null;
    if (parsed) refs.push({ ref, ...parsed, commit, committedAt });
  }
  return refs;
}
function listCheckpoints(projectRoot, change) {
  return listCheckpointRefs(projectRoot, change).map(({ ref, change: key, stage, commit }) => ({
    ref,
    change: key,
    stage,
    commit
  }));
}
function readCheckpoint(projectRoot, change, stage) {
  if (!isValidChangeUlid(change) || !isKnownStage(stage)) return null;
  const toplevel = gitToplevel(projectRoot);
  if (toplevel === null) return null;
  const read = runGit(
    toplevel,
    ["rev-parse", "--verify", "-q", `${checkpointRefName(change, stage)}^{commit}`],
    { timeout: CHECKPOINT_DEADLINE_MS }
  );
  const commit = read.stdout.trim();
  return read.ok && COMMIT_RE.test(commit) ? commit : null;
}
function removeCheckpointRef(projectRoot, ref) {
  if (parseCheckpointRef(ref) === null) return false;
  const toplevel = gitToplevel(projectRoot);
  if (toplevel === null) return false;
  return runGit(toplevel, ["update-ref", "-d", ref], { timeout: CHECKPOINT_DEADLINE_MS }).ok;
}
function removeChangeCheckpoints(projectRoot, change) {
  return listCheckpoints(projectRoot, change).filter((entry) => removeCheckpointRef(projectRoot, entry.ref)).map((entry) => entry.ref);
}
var GIT_CHECKPOINT_REFS = {
  list: (projectRoot) => listCheckpointRefs(projectRoot).map(({ ref, change, committedAt }) => ({
    ref,
    change,
    ...committedAt === null ? {} : { committed_at: committedAt }
  })),
  remove: (projectRoot, ref) => removeCheckpointRef(projectRoot, ref)
};

// src/feature-evidence/delivery.ts
init_esm_shims();
import { execFileSync as execFileSync2 } from "child_process";
import { mkdirSync as mkdirSync3, readFileSync as readFileSync4, renameSync as renameSync2, writeFileSync as writeFileSync2 } from "fs";
import { dirname as dirname2, join as join3 } from "path";

// src/pipeline/git-paths.ts
init_esm_shims();
import { execFileSync } from "child_process";
import { createHash } from "crypto";
import { copyFileSync as copyFileSync2, existsSync as existsSync2, mkdtempSync as mkdtempSync2, readFileSync as readFileSync2, rmSync as rmSync2 } from "fs";
import { tmpdir as tmpdir2 } from "os";
import { join as join2, resolve } from "path";
var DELETED_AT_START = "deleted";
var PINNED_DIFF_ARGS = [
  "-c",
  "core.quotepath=off",
  "diff",
  "--no-color",
  "--no-ext-diff",
  "--no-textconv",
  "--src-prefix=a/",
  "--dst-prefix=b/",
  "--submodule=short",
  "--find-renames"
];
function gitPathList(projectRoot, args) {
  try {
    return execFileSync("git", args, {
      cwd: projectRoot,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
      timeout: 5e3,
      maxBuffer: 16 * 1024 * 1024
    }).split("\0").filter((entry) => entry.length > 0);
  } catch {
    return null;
  }
}
function digestWorkingFile(projectRoot, relativePath) {
  try {
    return createHash("sha256").update(readFileSync2(join2(projectRoot, relativePath))).digest("hex");
  } catch {
    return null;
  }
}
function changedFilesSince(projectRoot, start) {
  const diff = gitPathList(projectRoot, ["diff", "--name-only", "--relative", "-z", start.commit]);
  const untracked = gitPathList(projectRoot, ["ls-files", "--others", "--exclude-standard", "-z"]);
  if (diff === null || untracked === null) return null;
  const merged = start.mergedBase ? gitPathList(projectRoot, ["diff", "--name-only", "--relative", "-z", start.mergedBase]) : null;
  if (start.mergedBase && merged === null) return null;
  const differsFromBase = merged ? new Set(merged) : null;
  const worktree = start.worktree ?? {};
  return [
    .../* @__PURE__ */ new Set([
      ...diff.filter((path) => !differsFromBase || differsFromBase.has(path)),
      ...untracked
    ])
  ].map((path) => path.replace(/\\/g, "/")).filter((path) => !isPaqadArtifactPath(path)).filter((path) => {
    const atStart = worktree[path];
    return atStart === void 0 || (digestWorkingFile(projectRoot, path) ?? DELETED_AT_START) !== atStart;
  }).sort();
}
function parseAddedLines(diff) {
  const added = {};
  let path = null;
  let inHunk = false;
  for (const line of diff.split("\n")) {
    if (line.startsWith("diff --git ")) {
      path = null;
      inHunk = false;
    } else if (!inHunk && line.startsWith("+++ ")) {
      const name = line.slice(4).replace(/\t$/u, "");
      path = name.startsWith("b/") ? name.slice(2) : null;
    } else if (line.startsWith("@@")) {
      inHunk = true;
    } else if (inHunk && path !== null && line.startsWith("+")) {
      (added[path] ??= []).push(line.slice(1));
    }
  }
  return Object.fromEntries(Object.entries(added).map(([file, lines]) => [file, lines.join("\n")]));
}
function readGit(projectRoot, args, env) {
  return execFileSync("git", args, {
    cwd: projectRoot,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
    timeout: 3e4,
    maxBuffer: 256 * 1024 * 1024,
    ...env ? { env } : {}
  });
}
function diffSeeingUntracked(projectRoot, diffArgs, untracked) {
  const scratch = mkdtempSync2(join2(tmpdir2(), "paqad-index-"));
  try {
    const index = resolve(
      projectRoot,
      readGit(projectRoot, ["rev-parse", "--git-path", "index"]).trim()
    );
    const tempIndex = join2(scratch, "index");
    if (existsSync2(index)) copyFileSync2(index, tempIndex);
    const env = { ...process.env, GIT_INDEX_FILE: tempIndex };
    execFileSync(
      "git",
      ["--literal-pathspecs", "add", "-N", "--pathspec-from-file=-", "--pathspec-file-nul"],
      {
        cwd: projectRoot,
        input: untracked.join("\0"),
        stdio: ["pipe", "ignore", "ignore"],
        timeout: 3e4,
        env
      }
    );
    return readGit(projectRoot, diffArgs, env);
  } catch {
    return null;
  } finally {
    rmSync2(scratch, { recursive: true, force: true });
  }
}
function addedLinesSince(projectRoot, start) {
  const changed = changedFilesSince(projectRoot, start);
  const untracked = gitPathList(projectRoot, ["ls-files", "--others", "--exclude-standard", "-z"]);
  if (changed === null || untracked === null) return null;
  const inChange = new Set(changed);
  const newFiles = untracked.filter(
    (path) => !path.endsWith("/") && inChange.has(path.replace(/\\/g, "/"))
  );
  const diffArgs = [...PINNED_DIFF_ARGS, "-U0", "--relative", start.commit];
  const seen = newFiles.length === 0 ? null : diffSeeingUntracked(projectRoot, diffArgs, newFiles);
  let diff;
  try {
    diff = seen ?? readGit(projectRoot, diffArgs);
  } catch {
    return null;
  }
  const added = Object.fromEntries(
    Object.entries(parseAddedLines(diff)).filter(([path]) => inChange.has(path))
  );
  if (seen !== null) return added;
  for (const path of newFiles) {
    const normalized = path.replace(/\\/g, "/");
    try {
      added[normalized] = readFileSync2(join2(projectRoot, normalized), "utf8");
    } catch {
    }
  }
  return added;
}
function isPaqadArtifactPath(filePath) {
  const normalized = filePath.replace(/\\/g, "/");
  return normalized === ".paqad" || normalized.startsWith(".paqad/") || normalized.includes("/.paqad/");
}

// src/feature-evidence/bundle-document.ts
init_esm_shims();
import { mkdirSync as mkdirSync2, readFileSync as readFileSync3, renameSync, writeFileSync } from "fs";
var UNKNOWN_DOCUMENT_SESSION = "unknown";
function documentSessionId(projectRoot, dirName, sessionId) {
  const given = sessionId?.trim();
  if (given) return given;
  return readFeatureRecord(projectRoot, dirName)?.session_id ?? UNKNOWN_DOCUMENT_SESSION;
}
function stampFeatureDocument(input) {
  return buildDocumentEnvelope({
    docType: input.docType,
    change: featureChangeKey(input.dirName),
    sessionId: documentSessionId(input.projectRoot, input.dirName, input.sessionId),
    schemaVersion: input.schemaVersion,
    now: input.now,
    body: input.body
  });
}
function readFeatureIndexEntries(projectRoot, dirName, file, key) {
  try {
    const parsed = JSON.parse(
      readFileSync3(join(projectRoot, featureFilePath(dirName, file)), "utf8")
    );
    return Array.isArray(parsed[key]) ? parsed[key] : null;
  } catch {
    return null;
  }
}
function writeFeatureIndexDocument(input) {
  const rel = featureFilePath(input.dirName, input.file);
  const current = readFeatureIndexEntries(
    input.projectRoot,
    input.dirName,
    input.file,
    input.key
  );
  if (current === null && input.entries.length === 0) {
    return { path: null, written: false };
  }
  if (current !== null && JSON.stringify(current) === JSON.stringify(input.entries)) {
    return { path: rel, written: false };
  }
  const doc = stampFeatureDocument({
    projectRoot: input.projectRoot,
    dirName: input.dirName,
    docType: input.docType,
    schemaVersion: input.schemaVersion,
    sessionId: input.sessionId,
    body: { [input.key]: input.entries },
    now: input.now
  });
  const abs = join(input.projectRoot, rel);
  mkdirSync2(dirname(abs), { recursive: true });
  const tmp = `${abs}.tmp-${process.pid}`;
  writeFileSync(tmp, `${JSON.stringify(doc, null, 2)}
`, "utf8");
  renameSync(tmp, abs);
  return { path: rel, written: true };
}

// src/feature-evidence/delivery.ts
var DELIVERY_DOC_TYPE = "paqad.delivery";
var DELIVERY_SCHEMA_VERSION = 2;
var TICKET_ACTION_IDS = [
  "on_pr_open",
  "on_ci_green",
  "on_hld_post"
];
function emptyCommitDecision() {
  return { asked: false, answer: null, recorded_at: null };
}
function emptyDelivery() {
  return {
    schema_version: DELIVERY_SCHEMA_VERSION,
    doc_type: DELIVERY_DOC_TYPE,
    commits: [],
    head_sha: null,
    merge_commit: null,
    commit_decision: emptyCommitDecision(),
    last_link_attempt: null
  };
}
function isDelivery(value) {
  if (typeof value !== "object" || value === null) return false;
  const r = value;
  return r.doc_type === DELIVERY_DOC_TYPE && Array.isArray(r.commits);
}
function atomicWriteJson(absPath, value) {
  mkdirSync3(dirname2(absPath), { recursive: true });
  const tmp = `${absPath}.tmp`;
  writeFileSync2(tmp, `${JSON.stringify(value, null, 2)}
`, "utf8");
  renameSync2(tmp, absPath);
}
function readFeatureDelivery(projectRoot, dirName) {
  try {
    const parsed = JSON.parse(
      readFileSync4(join3(projectRoot, featureFilePath(dirName, "delivery")), "utf8")
    );
    if (isDelivery(parsed)) return parsed;
  } catch {
  }
  return emptyDelivery();
}
function writeFeatureDelivery(projectRoot, dirName, record, recordedAt, sessionId) {
  if (record.branch || record.base_branch) {
    const current = readFeatureRecord(projectRoot, dirName);
    recordBranch(
      projectRoot,
      dirName,
      current?.branch ? null : record.branch,
      current?.base_branch ? null : record.base_branch
    );
  }
  const stamped = stampFeatureDocument({
    projectRoot,
    dirName,
    docType: DELIVERY_DOC_TYPE,
    schemaVersion: DELIVERY_SCHEMA_VERSION,
    sessionId,
    now: recordedAt === void 0 ? void 0 : () => new Date(recordedAt),
    body: {
      commits: record.commits,
      head_sha: record.head_sha,
      merge_commit: record.merge_commit,
      commit_decision: record.commit_decision ?? emptyCommitDecision(),
      last_link_attempt: record.last_link_attempt ?? null,
      start_commit: record.start_commit ?? null,
      ...record.start_worktree ? { start_worktree: record.start_worktree } : {},
      ...record.start_worktree_truncated ? { start_worktree_truncated: true } : {},
      commit_split: record.commit_split ?? null,
      push: record.push ?? null,
      pr: record.pr ?? null,
      ...record.extra_prs && record.extra_prs.length > 0 ? { extra_prs: record.extra_prs } : {},
      ci: record.ci ?? null,
      ...record.ci_read ? { ci_read: record.ci_read } : {},
      ...record.ticket_actions && record.ticket_actions.length > 0 ? { ticket_actions: record.ticket_actions } : {}
    }
  });
  atomicWriteJson(join3(projectRoot, featureFilePath(dirName, "delivery")), stamped);
  return stamped;
}
function featureDeliveryBranch(projectRoot, dirName) {
  return readChangeConstants(projectRoot, dirName).branch ?? readFeatureDelivery(projectRoot, dirName).branch ?? null;
}
function recordBranch(projectRoot, dirName, branch, baseBranch) {
  const patch = {};
  if (branch) patch.branch = branch;
  if (baseBranch) patch.base_branch = baseBranch;
  if (Object.keys(patch).length > 0) {
    updateFeatureRecord(projectRoot, dirName, patch);
  }
}
function refreshCommitSplit(projectRoot, dirName, record) {
  try {
    const feature = readFeatureRecord(projectRoot, dirName);
    const fork = forkBranchOf(projectRoot, readGitState(projectRoot).branch);
    record.commit_split = computeCommitSplit(projectRoot, {
      baseBranch: fork ?? feature?.base_branch ?? void 0,
      startCommit: record.start_commit ?? null,
      ownTickets: changeOwnTickets(feature?.issue, feature?.branch ?? null)
    });
  } catch {
  }
  return record;
}
function seedFeatureDelivery(projectRoot, dirName, input) {
  const record = readFeatureDelivery(projectRoot, dirName);
  record.commit_decision = record.commit_decision ?? emptyCommitDecision();
  if (!record.start_commit && input.startCommit) {
    record.start_commit = input.startCommit;
    const worktree = captureStartWorktree(projectRoot);
    if (worktree) {
      record.start_worktree = worktree.files;
      if (worktree.truncated) record.start_worktree_truncated = true;
    }
  }
  refreshCommitSplit(projectRoot, dirName, record);
  return writeFeatureDelivery(projectRoot, dirName, record, input.recordedAt, input.sessionId);
}
var START_WORKTREE_CAP = 2e3;
function captureStartWorktree(projectRoot) {
  const changed = gitPathList(projectRoot, ["diff", "--name-only", "--relative", "-z", "HEAD"]);
  const untracked = gitPathList(projectRoot, ["ls-files", "--others", "--exclude-standard", "-z"]);
  if (changed === null || untracked === null) return null;
  const paths = [.../* @__PURE__ */ new Set([...changed, ...untracked])].filter((path) => !isPaqadArtifactPath(path)).sort();
  const files = {};
  for (const path of paths.slice(0, START_WORKTREE_CAP)) {
    files[path] = digestWorkingFile(projectRoot, path) ?? DELETED_AT_START;
  }
  return { files, truncated: paths.length > START_WORKTREE_CAP };
}
function readChangeStartPoint(projectRoot, dirName, fallbackBase) {
  const delivery = readFeatureDelivery(projectRoot, dirName);
  const worktree = delivery.start_worktree ?? null;
  const start = delivery.start_commit ?? null;
  const state = readGitState(projectRoot, fallbackBase ? { baseBranch: fallbackBase } : {});
  const fork = forkBranchOf(projectRoot, state.branch);
  if (start && git(projectRoot, ["merge-base", "--is-ancestor", start, "HEAD"]) !== void 0) {
    const merged = latestMergedBase(projectRoot, start, state.head_commit, [
      fork,
      state.base_branch
    ]);
    return {
      commit: merged.after ?? start,
      source: "start_commit",
      base: null,
      worktree,
      mergedBase: merged.after ? null : merged.beside
    };
  }
  const forkPoint = fork ? git(projectRoot, ["merge-base", "HEAD", fork]) : void 0;
  if (fork && forkPoint) {
    return { commit: forkPoint, source: "fork-point", base: fork, worktree };
  }
  if (state.base_commit) {
    return {
      commit: state.base_commit,
      source: "fallback-base",
      base: state.base_branch ?? null,
      worktree
    };
  }
  return null;
}
function latestMergedBase(projectRoot, start, head, bases) {
  const descends = (older, newer) => git(projectRoot, ["merge-base", "--is-ancestor", older, newer]) !== void 0;
  const latest = { after: null, beside: null };
  for (const base of new Set(bases.filter((name) => Boolean(name)))) {
    const point = git(projectRoot, ["merge-base", "HEAD", base]);
    if (!point || point === start || point === head || descends(point, start)) continue;
    const slot = descends(start, point) ? "after" : "beside";
    const current = latest[slot];
    if (current === null || descends(current, point)) latest[slot] = point;
  }
  return latest;
}
function setCommitDecision(projectRoot, dirName, answer, recordedAt) {
  const record = readFeatureDelivery(projectRoot, dirName);
  record.commit_decision = { asked: answer !== "user-requested", answer, recorded_at: recordedAt };
  return writeFeatureDelivery(projectRoot, dirName, record, recordedAt);
}
function recordLinkAttempt(projectRoot, dirName, reason, capturedAt) {
  const record = readFeatureDelivery(projectRoot, dirName);
  record.last_link_attempt = `${capturedAt}: ${reason}`;
  return writeFeatureDelivery(projectRoot, dirName, record, capturedAt);
}
function git(projectRoot, args) {
  try {
    return execFileSync2("git", args, {
      cwd: projectRoot,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"]
    }).trim();
  } catch {
    return void 0;
  }
}
var FIELD_SEPARATOR = String.fromCharCode(31);
function commitsSinceBase(projectRoot, baseRef, headRef = "HEAD") {
  const range = baseRef ? `${baseRef}..${headRef}` : headRef;
  const out = git(projectRoot, ["log", range, "--format=%H%x1f%s"]);
  if (!out) return [];
  return out.split("\n").filter(Boolean).map((line) => {
    const [sha, ...rest] = line.split(FIELD_SEPARATOR);
    return { sha, subject: rest.join(FIELD_SEPARATOR) };
  });
}
function reconcileDeliveryFromGit(projectRoot, dirName, capturedAt, options = {}) {
  const state = readGitState(projectRoot, { baseBranch: options.baseBranch });
  const record = readFeatureDelivery(projectRoot, dirName);
  const seen = new Set(record.commits.map((c) => c.sha));
  for (const commit of commitsSinceBase(projectRoot, state.base_branch)) {
    if (!seen.has(commit.sha)) {
      record.commits.push(commit);
      seen.add(commit.sha);
    }
  }
  recordBranch(projectRoot, dirName, state.branch, state.base_branch);
  record.head_sha = state.head_commit ?? record.head_sha;
  refreshCommitSplit(projectRoot, dirName, record);
  return writeFeatureDelivery(projectRoot, dirName, record, capturedAt);
}
function stampMergeCommit(projectRoot, dirName, mergeSha, capturedAt) {
  const record = readFeatureDelivery(projectRoot, dirName);
  record.merge_commit = mergeSha;
  return writeFeatureDelivery(projectRoot, dirName, record, capturedAt);
}
function resolveDeliveryFeatureByBranch(projectRoot, branch, activeDirName) {
  const matches = listFeatureDirs(projectRoot).filter(
    (dirName) => featureDeliveryBranch(projectRoot, dirName) === branch
  );
  if (matches.length === 0) return null;
  if (activeDirName && matches.includes(activeDirName)) return activeDirName;
  const newest = (dirs) => [...dirs].sort((x, y) => featureChangeKey(x).localeCompare(featureChangeKey(y))).at(-1) ?? null;
  const notDone = matches.filter(
    (dirName) => !isFeatureFinished(readFeatureRecord(projectRoot, dirName)?.status)
  );
  return newest(notDone.length > 0 ? notDone : matches);
}
function recordCommitForBranch(projectRoot, active, commit, capturedAt) {
  const branch = git(projectRoot, ["branch", "--show-current"]);
  const dirName = (branch ? resolveDeliveryFeatureByBranch(projectRoot, branch, active) : null) ?? active;
  if (!dirName) return null;
  const record = readFeatureDelivery(projectRoot, dirName);
  if (featureDeliveryBranch(projectRoot, dirName) === null) {
    recordBranch(projectRoot, dirName, branch);
  }
  if (!record.commits.some((c) => c.sha === commit.sha)) {
    record.commits.push(commit);
  }
  record.head_sha = commit.sha;
  refreshCommitSplit(projectRoot, dirName, record);
  writeFeatureDelivery(projectRoot, dirName, record, capturedAt);
  return dirName;
}
var CI_RANK = { pass: 2, fail: 2, pending: 1, unknown: 0 };
function definedFields(patch) {
  return Object.fromEntries(
    Object.entries(patch).filter(([, value]) => value !== void 0)
  );
}
function mergeCi(previous, next) {
  if (!previous || previous.sha !== next.sha) return next;
  if (CI_RANK[next.state] < CI_RANK[previous.state]) return previous;
  return { ...previous, ...definedFields(next) };
}
function readingIsOlder(record, readAt) {
  if (readAt === void 0) return false;
  const started = Date.parse(readAt);
  return [record.pr?.at, record.ci?.at].some(
    (stored) => stored !== void 0 && Date.parse(stored) > started
  );
}
function recordShip(projectRoot, dirName, patch, at) {
  const record = readFeatureDelivery(projectRoot, dirName);
  const stale = readingIsOlder(record, patch.read_at);
  if (patch.push)
    record.push = { ...record.push, ...definedFields(patch.push), at };
  if (patch.ci_read) record.ci_read = { ...patch.ci_read, at };
  if (patch.pr && !stale) {
    record.pr = {
      number: null,
      url: null,
      draft: null,
      ...record.pr,
      ...definedFields(patch.pr),
      first_at: record.pr?.first_at ?? record.pr?.at ?? at,
      at
    };
  }
  if (patch.extra_prs) {
    record.extra_prs = patch.extra_prs.map((pr) => ({
      number: null,
      url: null,
      draft: null,
      ...definedFields(pr),
      at
    }));
  }
  if (patch.ci && !stale) record.ci = mergeCi(record.ci, { ...patch.ci, at });
  return writeFeatureDelivery(projectRoot, dirName, record, at);
}
function queueTicketAction(projectRoot, dirName, action, at) {
  const record = readFeatureDelivery(projectRoot, dirName);
  const others = (record.ticket_actions ?? []).filter((entry) => entry.id !== action.id);
  record.ticket_actions = [...others, action];
  return writeFeatureDelivery(projectRoot, dirName, record, at);
}
function settleTicketAction(projectRoot, dirName, id, state, reason, at) {
  const record = readFeatureDelivery(projectRoot, dirName);
  const actions = record.ticket_actions ?? [];
  const found = actions.find((entry) => entry.id === id);
  if (!found) {
    const known = actions.map((entry) => entry.id).join(", ") || "none";
    return {
      ok: false,
      message: `No ticket move ${id} is queued for this change (queued: ${known}).`
    };
  }
  const settled = { ...found, state, reason, at };
  record.ticket_actions = actions.map((entry) => entry.id === id ? settled : entry);
  writeFeatureDelivery(projectRoot, dirName, record, at);
  return { ok: true, action: settled };
}
function pendingTicketActions(record) {
  return (record.ticket_actions ?? []).filter((entry) => entry.state === "pending");
}

// src/feature-evidence/ledger-append.ts
init_esm_shims();
import { createHash as createHash2 } from "crypto";
import {
  closeSync,
  existsSync as existsSync3,
  fstatSync,
  fsyncSync,
  mkdirSync as mkdirSync4,
  openSync,
  readSync,
  readdirSync,
  rmdirSync,
  writeSync
} from "fs";
import { dirname as dirname3, join as join4 } from "path";
var BUNDLE_LOCK_NAME = ".lock";
var LEDGER_LOCK_TIMEOUT_MS = 200;
var LEDGER_LOCK_STALE_MS = 6e4;
var LOST_LOCK_RETRIES = 3;
var DEDUPE_WINDOW_MS = 1e4;
var LOCK_TIMEOUT_NOTE = "lock-timeout";
var AFTER_TORN_LINE_NOTE = "after-torn-line";
var TAIL_BYTES = 256 * 1024;
var BODY_HASH_EXCLUDED = /* @__PURE__ */ new Set([
  "ts",
  "recorded_at",
  "note",
  "prev_hash",
  "chain_note",
  "content_hash",
  "idempotency_key",
  "host_pid",
  "artifact_paths"
]);
function bundleLockPath(projectRoot, dirName) {
  return join4(projectRoot, featureDir(dirName), BUNDLE_LOCK_NAME);
}
function bodyHash(row) {
  const body = {};
  for (const key of Object.keys(row).sort()) {
    if (!BODY_HASH_EXCLUDED.has(key)) body[key] = row[key];
  }
  return createHash2("sha256").update(JSON.stringify(body)).digest("hex");
}
function textField(value) {
  return typeof value === "string" && value !== "" ? value : null;
}
function rowKey(change, sessionId, row) {
  const owner = textField(row.agent_id) ?? sessionId;
  const stage = textField(row.stage) ?? "-";
  const status = textField(row.event_status) ?? "-";
  const id = textField(row.tool_use_id) ?? textField(row.refusal_id);
  const final = id ?? bodyHash(row);
  return {
    key: `${change}:${owner}:${stage}:${String(row.kind)}:${status}:${final}`,
    byValue: id !== null
  };
}
function readFileTail(path) {
  let fd;
  try {
    fd = openSync(path, "r");
  } catch (error) {
    if (error.code === "ENOENT") return { text: "", endsClean: true };
    throw error;
  }
  try {
    const size = fstatSync(fd).size;
    const length = Math.min(size, TAIL_BYTES);
    const buffer = Buffer.alloc(length);
    readSync(fd, buffer, 0, length, size - length);
    const text = buffer.toString("utf8");
    return { text, endsClean: text === "" || text.endsWith("\n") };
  } finally {
    closeSync(fd);
  }
}
function parseRow(line) {
  try {
    const parsed = JSON.parse(line);
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
}
function newestRow(lines) {
  for (let index = lines.length - 1; index >= 0; index -= 1) {
    const row = parseRow(lines[index]);
    if (row !== null) return row;
  }
  return null;
}
function sameStageMoved(row, candidate) {
  return (row.stage ?? null) === (candidate.stage ?? null) && row.kind !== candidate.kind;
}
function existingDuplicate(lines, key, nowMs, candidate) {
  const stored = key.byValue ? JSON.stringify(key.key).slice(1, -1) : null;
  for (let index = lines.length - 1; index >= 0; index -= 1) {
    const line = lines[index];
    if (stored !== null && !line.includes(stored)) continue;
    const row = parseRow(line);
    if (row === null) continue;
    if (row.idempotency_key !== key.key) {
      if (!key.byValue && sameStageMoved(row, candidate)) return null;
      continue;
    }
    if (key.byValue) return row;
    const at = Date.parse(String(row.recorded_at ?? ""));
    return !Number.isNaN(at) && Math.abs(nowMs - at) <= DEDUPE_WINDOW_MS ? row : null;
  }
  return null;
}
function openForAppend(path, beforeCreate) {
  for (let created = false; ; created = true) {
    try {
      return openSync(path, "a");
    } catch (error) {
      if (created || error.code !== "ENOENT") throw error;
    }
    beforeCreate();
    mkdirSync4(dirname3(path), { recursive: true });
  }
}
function writeLine(path, line, guard) {
  const fd = openForAppend(path, guard);
  try {
    guard();
    writeSync(fd, line);
    fsyncSync(fd);
  } finally {
    closeSync(fd);
  }
}
function appendRow(input, lock) {
  const { projectRoot, sessionId, dirName, now } = input;
  const row = {
    ...input.row,
    agent: input.row.agent ?? ORCHESTRATOR_AGENT
  };
  const path = join4(projectRoot, featureFilePath(dirName, "stageEvidence"));
  const change = featureChangeKey(dirName);
  const key = rowKey(change, sessionId, row);
  const tail = readFileTail(path);
  const lines = tail.text.split("\n");
  const stampedAt = (now ?? (() => /* @__PURE__ */ new Date()))();
  const duplicate = row.kind === "verify" ? null : existingDuplicate(lines, key, stampedAt.getTime(), row);
  if (duplicate) return duplicate;
  const locked = lock !== null;
  const chain = {
    prev_hash: locked ? textField(newestRow(lines)?.content_hash) : null,
    ...locked ? {} : { chain_note: LOCK_TIMEOUT_NOTE },
    ...locked && !tail.endsClean ? { chain_note: AFTER_TORN_LINE_NOTE } : {}
  };
  const stamped = stampBundleRow({
    docType: STAGE_EVIDENCE_DOC_TYPE,
    change,
    sessionId,
    schemaVersion: STAGE_EVIDENCE_SCHEMA_VERSION,
    row: { ...row, idempotency_key: key.key, ...chain },
    validate: (candidate) => validateStageEvidenceRow(candidate),
    now: () => stampedAt
  });
  const guard = () => {
    if (lock) {
      lock.assertHeld();
      return;
    }
    const target = renamedBundle(projectRoot, dirName);
    if (target !== null) throw new BundleMoved(target);
  };
  writeLine(path, `${tail.endsClean ? "" : "\n"}${JSON.stringify(stamped)}
`, guard);
  return stamped;
}
function renamedBundle(projectRoot, dirName) {
  if (existsSync3(join4(projectRoot, featureFilePath(dirName, "stageEvidence")))) return null;
  const ulid = parseFeatureDirName(dirName)?.ulid;
  if (!ulid) return null;
  const base = dirname3(join4(projectRoot, featureDir(dirName)));
  let names;
  try {
    names = readdirSync(base);
  } catch {
    return null;
  }
  const sameChange = names.filter((name) => parseFeatureDirName(name)?.ulid === ulid);
  const holding = (file) => (name) => existsSync3(join4(projectRoot, featureFilePath(name, file)));
  const target = sameChange.find(holding("stageEvidence")) ?? sameChange.find(holding("feature")) ?? sameChange.sort()[0];
  return target === void 0 || target === dirName ? null : target;
}
var BundleMoved = class extends Error {
  constructor(target) {
    super(`bundle moved to ${target}`);
    this.target = target;
  }
  target;
};
function appendWithoutLock(input) {
  const target = renamedBundle(input.projectRoot, input.dirName);
  if (target !== null) return appendWithoutLock({ ...input, dirName: target });
  try {
    return appendRow(input, null);
  } catch (error) {
    if (error instanceof BundleMoved) {
      return appendWithoutLock({ ...input, dirName: error.target });
    }
    throw error;
  }
}
function appendChainedStageRow(input) {
  const { projectRoot, dirName } = input;
  const moved = renamedBundle(projectRoot, dirName);
  if (moved !== null) return appendChainedStageRow({ ...input, dirName: moved });
  for (let attempt = 0; attempt < LOST_LOCK_RETRIES; attempt += 1) {
    let entered = false;
    try {
      return withOwnedFileLockSync(
        bundleLockPath(projectRoot, dirName),
        (lock) => {
          entered = true;
          const target = renamedBundle(projectRoot, dirName);
          if (target !== null) throw new BundleMoved(target);
          return appendRow(input, lock);
        },
        { timeoutMs: LEDGER_LOCK_TIMEOUT_MS, staleMs: LEDGER_LOCK_STALE_MS }
      );
    } catch (error) {
      if (error instanceof BundleMoved) {
        try {
          rmdirSync(join4(projectRoot, featureDir(dirName)));
        } catch {
        }
        return appendChainedStageRow({ ...input, dirName: error.target });
      }
      if (error instanceof FileLockLostError) {
        const target = renamedBundle(projectRoot, dirName);
        if (target !== null) return appendChainedStageRow({ ...input, dirName: target });
        continue;
      }
      if (entered && !(error instanceof FileLockTimeoutError)) throw error;
      break;
    }
  }
  return appendWithoutLock(input);
}

// src/feature-evidence/stage-ledger.ts
function resolveActiveFeature(projectRoot, sessionId, input = {}) {
  if (input.title !== void 0) {
    return mintAndActivate(projectRoot, sessionId, input.title, input);
  }
  const active = reconcileSessionControl(projectRoot, sessionId, input.now);
  if (active) {
    return active;
  }
  const inFlight = adoptableInFlightOnBranch(projectRoot, sessionId, input.now);
  if (inFlight.length >= 2) {
    throw new Error(
      `stage isolation: ${inFlight.length} in-flight feature bundles on this branch (${inFlight.join(", ")}) \u2014 a change must keep one identity, so paqad will not mint a third. Close or finish the extra bundle(s), or pass an explicit change (stage start --title \u2026), before continuing.`
    );
  }
  if (inFlight.length === 0) {
    const held = heldInFlightOnBranch(projectRoot, sessionId, input.now);
    if (held.length > 0) {
      const running = held.map((h) => `${h.dirName} (stage ${h.stage})`).join(", ");
      throw new Error(
        `another session is running a stage in the change on this branch: ${running}. paqad will not take that change over or write into it. Pass --title "<what you are building>" to stage start to open this session's own change.`
      );
    }
  }
  return mintAndActivate(projectRoot, sessionId, UNTITLED_FEATURE_TITLE, input);
}
function mintAndActivate(projectRoot, sessionId, title, input) {
  const minted = mintFeatureDirName({
    title,
    issue: input.issue,
    ulid: input.ulid,
    ulidSeed: input.ulidSeed
  });
  setActiveFeature(projectRoot, sessionId, minted.dirName, { lane: input.lane, now: input.now });
  return minted.dirName;
}
function featureStagePath(dirName) {
  return featureFilePath(dirName, "stageEvidence");
}
function appendFeatureStageRow(projectRoot, sessionId, dirName, row, now) {
  return appendChainedStageRow({ projectRoot, sessionId, dirName, row, now });
}
function recordChangeConstants(projectRoot, dirName, input, now) {
  const patch = {};
  if (input.adapter && input.adapter !== BACKSTOP_WRITER) patch.adapter = input.adapter;
  if (input.lane) patch.lane = input.lane;
  if (input.lane && input.laneSource) patch.laneSource = input.laneSource;
  if (input.branch) patch.branch = input.branch;
  if (input.baseBranch) patch.base_branch = input.baseBranch;
  if (input.kind) patch.kind = input.kind;
  if (Object.keys(patch).length > 0) {
    updateFeatureRecord(projectRoot, dirName, patch, now);
  }
}
function readFeatureStageUnit(projectRoot, dirName) {
  return readUnitFile(projectRoot, featureStagePath(dirName));
}
function foldFeature(projectRoot, sessionId, dirName) {
  const rows = readFeatureStageUnit(projectRoot, dirName);
  const fold = foldRowsWithKey(rows, {
    sessionId,
    changeKey: dirName,
    promptOrdinal: 0,
    lane: readChangeConstants(projectRoot, dirName, rows).lane
  });
  return augmentWithBundleArtifacts(fold, {
    plan: bundleFileNonEmpty(projectRoot, dirName, "plan"),
    specification: bundleFileNonEmpty(projectRoot, dirName, "specification")
  });
}
function recordedLaneOrFull(projectRoot, sessionId, dirName) {
  if (!dirName) return "full";
  try {
    return foldFeature(projectRoot, sessionId, dirName).lane ?? "full";
  } catch {
    return "full";
  }
}
function bundleFileNonEmpty(projectRoot, dirName, file) {
  try {
    return readFileSync5(join5(projectRoot, featureFilePath(dirName, file))).length > 0;
  } catch {
    return false;
  }
}
function currentFeature(projectRoot, sessionId, now) {
  return reconcileSessionControl(projectRoot, sessionId, now);
}
function resolveActiveChange(projectRoot, hint) {
  const sessionId = resolveSessionId(
    projectRoot,
    hint ?? process.env.SE_SESSION ?? process.env.CLAUDE_SESSION_ID ?? null
  );
  const dirName = currentFeature(projectRoot, sessionId);
  return dirName ? { dirName, sessionId, key: featureChangeKey(dirName) } : null;
}
function activeChangeKey(projectRoot, hint) {
  return resolveActiveChange(projectRoot, hint)?.key ?? null;
}
function peekActiveChangeKey(projectRoot, hint) {
  const sessionId = (hint ?? process.env.SE_SESSION ?? process.env.CLAUDE_SESSION_ID ?? "").trim();
  if (sessionId === "") return null;
  const active = readSessionControl(projectRoot, sessionId).active;
  if (active === null || !isBundleMaterialized(projectRoot, active)) return null;
  if (isBundleClosed(projectRoot, active)) return null;
  return featureChangeKey(active);
}
function openFeatureChange(projectRoot, sessionId, input) {
  const dirName = resolveActiveFeature(projectRoot, sessionId, input);
  const gitState = readGitState(projectRoot);
  const seeded = seedFeatureRecord(projectRoot, dirName, {
    adapter: input.adapter,
    sessionId,
    lane: input.lane ?? null,
    branch: gitState.branch ?? null,
    baseBranch: gitState.base_branch ?? null,
    kind: input.kind,
    now: input.now
  });
  if (seeded) {
    recordChangeConstants(
      projectRoot,
      dirName,
      {
        adapter: input.adapter,
        lane: input.lane ?? null,
        branch: gitState.branch ?? null,
        baseBranch: gitState.base_branch ?? null,
        kind: input.kind
      },
      input.now
    );
  }
  const hasOpen = readFeatureStageUnit(projectRoot, dirName).some((row) => row.kind === "open");
  if (!hasOpen) {
    appendFeatureStageRow(projectRoot, sessionId, dirName, { kind: "open" }, input.now);
    try {
      seedFeatureDelivery(projectRoot, dirName, {
        sessionId,
        recordedAt: (input.now ?? (() => /* @__PURE__ */ new Date()))().toISOString(),
        startCommit: gitState.head_commit ?? null
      });
    } catch {
    }
  }
  return dirName;
}
function closeActiveFeature(projectRoot, sessionId, now) {
  const active = currentFeature(projectRoot, sessionId);
  if (!active) {
    return;
  }
  const rows = readFeatureStageUnit(projectRoot, active);
  if (rows.length > 0 && !isBundleClosed(projectRoot, active)) {
    appendFeatureStageRow(
      projectRoot,
      sessionId,
      active,
      {
        kind: "close",
        event_status: "completed",
        note: "closed; active pointer released"
      },
      now
    );
  }
  updateFeatureRecord(projectRoot, active, { status: "done" }, now);
  markDone(projectRoot, sessionId, active, now);
  removeChangeCheckpoints(projectRoot, featureChangeKey(active));
}
function resolveFeatureRef(projectRoot, sessionId, ref) {
  const control = readSessionControl(projectRoot, sessionId);
  const known = [...control.paused].reverse();
  if (control.active) {
    known.push(control.active);
  }
  const onDisk = listFeatureDirs(projectRoot).filter((dirName) => !known.includes(dirName));
  const needle = ref.trim().replace(/^#/, "");
  for (const candidates of [known, onDisk]) {
    const match = matchFeatureRef(candidates, ref, needle);
    if (match) {
      return match;
    }
  }
  return null;
}
function matchFeatureRef(candidates, ref, needle) {
  for (const dirName of candidates) {
    if (dirName === ref || dirName === needle) {
      return dirName;
    }
    const parts = parseFeatureDirName(dirName);
    if (!parts) {
      continue;
    }
    if (parts.ulid === needle || parts.issue === needle || parts.slug === needle) {
      return dirName;
    }
  }
  for (const dirName of candidates) {
    const parts = parseFeatureDirName(dirName);
    if (parts && parts.slug.includes(needle)) {
      return dirName;
    }
  }
  return null;
}
function resumeFeatureByRef(projectRoot, sessionId, ref, now) {
  const dirName = resolveFeatureRef(projectRoot, sessionId, ref);
  if (!dirName) {
    return null;
  }
  if (isBundleClosed(projectRoot, dirName)) {
    appendFeatureStageRow(
      projectRoot,
      sessionId,
      dirName,
      { kind: "open", note: "reopened via resume" },
      now
    );
    updateFeatureRecord(projectRoot, dirName, { status: "active" }, now);
  }
  if (resumeFeature(projectRoot, sessionId, dirName, now)) {
    return dirName;
  }
  setActiveFeature(projectRoot, sessionId, dirName, { now, writtenBy: "resume" });
  return dirName;
}

export {
  documentSessionId,
  stampFeatureDocument,
  readFeatureIndexEntries,
  writeFeatureIndexDocument,
  CHECKPOINT_REF_ROOT,
  checkpointRefName,
  diffSinceCheckpoint,
  writeCheckpoint,
  readCheckpoint,
  removeChangeCheckpoints,
  GIT_CHECKPOINT_REFS,
  PINNED_DIFF_ARGS,
  gitPathList,
  changedFilesSince,
  addedLinesSince,
  isPaqadArtifactPath,
  TICKET_ACTION_IDS,
  readFeatureDelivery,
  refreshCommitSplit,
  readChangeStartPoint,
  setCommitDecision,
  recordLinkAttempt,
  reconcileDeliveryFromGit,
  stampMergeCommit,
  resolveDeliveryFeatureByBranch,
  recordCommitForBranch,
  recordShip,
  queueTicketAction,
  settleTicketAction,
  pendingTicketActions,
  BUNDLE_LOCK_NAME,
  LEDGER_LOCK_STALE_MS,
  bundleLockPath,
  resolveActiveFeature,
  featureStagePath,
  appendFeatureStageRow,
  recordChangeConstants,
  readFeatureStageUnit,
  foldFeature,
  recordedLaneOrFull,
  currentFeature,
  resolveActiveChange,
  activeChangeKey,
  peekActiveChangeKey,
  openFeatureChange,
  closeActiveFeature,
  resolveFeatureRef,
  resumeFeatureByRef
};
