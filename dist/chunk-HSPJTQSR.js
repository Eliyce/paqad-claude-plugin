import { createRequire as __paqadCreateRequire } from 'module'; const require = __paqadCreateRequire(import.meta.url);
import {
  STAGE_SETTINGS_DIR
} from "./chunk-EY2IQF7V.js";
import {
  SAFE_SESSION_FILE_ID,
  checkPaqadPath,
  localLivenessContext,
  readHeartbeat,
  removePaqadPath,
  takeHousekeepingLock
} from "./chunk-WDEA43GE.js";
import {
  judgeHeartbeat
} from "./chunk-MTQ7EYVG.js";
import {
  readFeatureStageUnit
} from "./chunk-TZLSNJGY.js";
import {
  execaSync
} from "./chunk-X4FRGXZ2.js";
import {
  releaseLock,
  tryAcquireLock
} from "./chunk-JRBUHAMV.js";
import {
  isFeatureFinished,
  readFeatureRecord,
  runningStageOfOtherSession
} from "./chunk-S3YJRHDW.js";
import {
  resolveHousekeepingSettings
} from "./chunk-N33SWINQ.js";
import {
  readSessionControl
} from "./chunk-RI6GLZML.js";
import {
  featureChangeKey,
  isFeatureDirName
} from "./chunk-67Y3GIWC.js";
import {
  dirname,
  isAbsolute,
  join,
  normalize,
  relative,
  resolve
} from "./chunk-CHKUF7O2.js";
import {
  PATHS
} from "./chunk-7Q6EAGLN.js";
import {
  init_esm_shims
} from "./chunk-ALT4ZLQ4.js";

// src/feature-evidence/housekeeping.ts
init_esm_shims();
import { appendFileSync, existsSync, mkdirSync as mkdirSync2, readdirSync, realpathSync } from "fs";
import { tmpdir } from "os";

// src/background/debounce-marker.ts
init_esm_shims();
import { mkdirSync, statSync, utimesSync, writeFileSync } from "fs";
import { dirname as dirname2 } from "path";
function shouldDebounce(markerPath, debounceMs, now = Date.now) {
  if (debounceMs <= 0) {
    return false;
  }
  let mtimeMs;
  try {
    mtimeMs = statSync(markerPath).mtimeMs;
  } catch {
    return false;
  }
  return now() - mtimeMs < debounceMs;
}
function touchMarker(markerPath, now = Date.now) {
  try {
    mkdirSync(dirname2(markerPath), { recursive: true });
  } catch {
  }
  const seconds = now() / 1e3;
  try {
    utimesSync(markerPath, seconds, seconds);
  } catch {
    writeFileSync(markerPath, "");
    try {
      utimesSync(markerPath, seconds, seconds);
    } catch {
    }
  }
}

// src/background/worker-harness.ts
init_esm_shims();
import { spawn } from "child_process";
function triggerRefresh(spec, deps = {}) {
  const now = deps.now ?? Date.now;
  const spawnWorker = deps.spawnWorker ?? spawnDetachedWorker;
  if (shouldDebounce(spec.markerPath, spec.debounceMs, now)) {
    return { spawned: false, reason: "debounced" };
  }
  const lock = tryAcquireLock(spec.lockDir, { staleLockMs: spec.staleLockMs, now });
  if (!lock.acquired) {
    return { spawned: false, reason: "in-flight" };
  }
  touchMarker(spec.markerPath, now);
  try {
    spawnWorker(spec.worker);
  } catch (error) {
    releaseLock(spec.lockDir);
    throw error;
  }
  return { spawned: true };
}
function spawnDetachedWorker(worker) {
  const child = spawn(process.execPath, [worker.modulePath, ...worker.args ?? []], {
    detached: true,
    stdio: "ignore",
    windowsHide: true,
    ...worker.cwd === void 0 ? {} : { cwd: worker.cwd },
    env: worker.env ? { ...process.env, ...worker.env } : process.env
  });
  child.unref();
}

// src/feature-evidence/housekeeping.ts
var HOUSEKEEPING_BUDGET_MS = 2e3;
var HOUSEKEEPING_INTERVAL_MS = 24 * 60 * 60 * 1e3;
var KEEP_FULL_LANE_BUNDLES_MIN = 5;
var DAY_MS = 24 * 60 * 60 * 1e3;
var GIT_TIMEOUT_MS = 1e4;
var CROCKFORD = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
var ULID_TIME_CHARS = 10;
var NO_CHECKPOINT_REFS = {
  list: () => [],
  remove: () => false
};
function runGit(projectRoot, args, input) {
  const result = execaSync("git", args, {
    cwd: projectRoot,
    reject: false,
    timeout: GIT_TIMEOUT_MS,
    windowsHide: true,
    stripFinalNewline: false,
    ...input === void 0 ? { stdin: "ignore" } : { input }
  });
  return { ok: result.exitCode === 0, stdout: result.stdout };
}
function compareText(a, b) {
  return Number(a > b) - Number(a < b);
}
function nulList(text) {
  return text.split("\0").filter((part) => part !== "");
}
function readGitGuard(projectRoot) {
  const inside = runGit(projectRoot, ["rev-parse", "--is-inside-work-tree"]);
  if (!inside.ok || inside.stdout.trim() !== "true") {
    return { isTracked: () => false, ignoredOf: (paths) => new Set(paths) };
  }
  const listed = runGit(projectRoot, ["ls-files", "-z", "--", PATHS.AGENCY_DIR]);
  if (!listed.ok) return null;
  const files = new Set(nulList(listed.stdout));
  const dirs = /* @__PURE__ */ new Set();
  for (const file of files) {
    const parts = file.split("/");
    for (let index = 1; index < parts.length; index += 1) {
      dirs.add(parts.slice(0, index).join("/"));
    }
  }
  return {
    isTracked: (path) => files.has(path) || dirs.has(path),
    ignoredOf: (paths) => {
      if (paths.length === 0) return /* @__PURE__ */ new Set();
      const checked = runGit(projectRoot, ["check-ignore", "-z", "--stdin"], paths.join("\0"));
      return new Set(nulList(checked.stdout));
    }
  };
}
function nativeRealPath(path) {
  try {
    return normalize(realpathSync.native(path));
  } catch {
    return null;
  }
}
var NATIVE_WORKTREE_PROBE = {
  git: (projectRoot, args) => runGit(projectRoot, args),
  realPath: nativeRealPath,
  platform: process.platform
};
function worktreeRecords(fields) {
  const records = [];
  let current = null;
  for (const field of fields) {
    if (field.startsWith("worktree ")) {
      current = { path: field.slice("worktree ".length), bare: false, prunable: false };
      records.push(current);
    } else if (current !== null && field === "bare") {
      current.bare = true;
    } else if (current !== null && (field === "prunable" || field.startsWith("prunable "))) {
      current.prunable = true;
    }
  }
  return records;
}
function listWorktreeFields(projectRoot, probe) {
  const nul = probe.git(projectRoot, ["worktree", "list", "--porcelain", "-z"]);
  if (nul.ok) return nul.stdout.split("\0");
  const plain = probe.git(projectRoot, ["worktree", "list", "--porcelain"]);
  return plain.ok ? plain.stdout.split(/\r?\n/u) : null;
}
function comparablePath(path, platform) {
  const normalized = normalize(path);
  return platform === "win32" ? normalized.toLowerCase() : normalized;
}
function gitOtherWorktrees(projectRoot, probe = NATIVE_WORKTREE_PROBE) {
  const ownRoot = probe.realPath(projectRoot);
  if (ownRoot === null) return null;
  const inside = probe.git(projectRoot, ["rev-parse", "--is-inside-work-tree"]);
  if (!inside.ok || inside.stdout.trim() !== "true") return { roots: [], unreadable: [] };
  const top = probe.git(projectRoot, ["rev-parse", "--show-toplevel"]);
  const ownTop = top.ok ? probe.realPath(top.stdout.trim()) : null;
  if (ownTop === null) return null;
  const within = relative(
    comparablePath(ownTop, probe.platform),
    comparablePath(ownRoot, probe.platform)
  );
  if (within.startsWith("..") || isAbsolute(within)) return null;
  const depth = within.split("/").filter((part) => part !== "").length;
  const segments = normalize(ownRoot).split("/");
  const rel = segments.slice(segments.length - depth).join("/");
  const fields = listWorktreeFields(projectRoot, probe);
  if (fields === null) return null;
  const ownKey = comparablePath(ownTop, probe.platform);
  const roots = [];
  const unreadable = [];
  for (const record of worktreeRecords(fields)) {
    if (record.bare || record.prunable) continue;
    const treeTop = probe.realPath(record.path);
    if (treeTop === null) {
      unreadable.push(record.path);
      continue;
    }
    if (comparablePath(treeTop, probe.platform) === ownKey) continue;
    roots.push(join(treeTop, rel));
  }
  return { roots: roots.sort(compareText), unreadable: unreadable.sort(compareText) };
}
function readEntries(projectRoot, relDir) {
  try {
    return readdirSync(join(projectRoot, relDir), { withFileTypes: true }).sort(
      (a, b) => compareText(a.name, b.name)
    );
  } catch {
    return [];
  }
}
var SESSION_FILE_DIRS = [
  { dir: PATHS.HUD_DIR, idOf: (name) => name.split(".")[0] },
  { dir: PATHS.FEATURE_EVIDENCE_SESSION_DIR, idOf: (name) => name.split(".")[0] },
  {
    dir: `${PATHS.AGENCY_SESSION_DIR}/${STAGE_SETTINGS_DIR}`,
    idOf: (name) => name.split(".")[0]
  },
  { dir: `${PATHS.AGENCY_SESSION_DIR}/plugin-active.d`, idOf: (name) => name }
];
function sessionControlIds(projectRoot) {
  return readEntries(projectRoot, PATHS.FEATURE_EVIDENCE_SESSION_DIR).filter((entry) => entry.isFile() && entry.name.endsWith(".json")).map((entry) => entry.name.slice(0, -".json".length)).filter((id) => SAFE_SESSION_FILE_ID.test(id));
}
function readBundles(projectRoot, refused) {
  const heldBySession = /* @__PURE__ */ new Map();
  const activeBySession = /* @__PURE__ */ new Map();
  for (const id of sessionControlIds(projectRoot)) {
    const control = readSessionControl(projectRoot, id);
    const names = [control.active, ...control.paused].filter(
      (name) => typeof name === "string" && name !== ""
    );
    heldBySession.set(id, names);
    if (typeof control.active === "string" && control.active !== "") {
      activeBySession.set(id, control.active);
    }
  }
  const open = /* @__PURE__ */ new Set();
  const closed = [];
  for (const entry of readEntries(projectRoot, PATHS.FEATURE_EVIDENCE_DIR)) {
    if (!isFeatureDirName(entry.name)) continue;
    if (entry.isSymbolicLink()) {
      refused.push({ path: `${PATHS.FEATURE_EVIDENCE_DIR}/${entry.name}`, reason: "symlink" });
      continue;
    }
    if (!entry.isDirectory()) continue;
    const record = readFeatureRecord(projectRoot, entry.name);
    const closedAt = record === null ? Number.NaN : Date.parse(record.updated_at);
    if (record === null || !isFeatureFinished(record.status) || !Number.isFinite(closedAt)) {
      open.add(entry.name);
      continue;
    }
    closed.push({ dir: entry.name, closedAt, full: record.lane === "full" });
  }
  return { open, closed, heldBySession, activeBySession };
}
function runningLane(projectRoot, bundles, context) {
  for (const [sessionId, active] of [...bundles.activeBySession].sort(
    ([a], [b]) => compareText(a, b)
  )) {
    if (!bundles.open.has(active)) continue;
    if (judgeHeartbeat(readHeartbeat(projectRoot, sessionId), context) === "alive") {
      return `change ${active} is running in session ${sessionId}`;
    }
  }
  for (const dir of [...bundles.open].sort()) {
    const stage = runningStageOfOtherSession(
      readFeatureStageUnit(projectRoot, dir),
      null,
      context.now
    );
    if (stage !== null) return `the ${stage} stage of change ${dir} is running`;
  }
  return null;
}
function bundlesToRemove(bundles, settings, nowMs) {
  const newestFirst = [...bundles.closed].sort(
    (a, b) => b.closedAt - a.closedAt || compareText(b.dir, a.dir)
  );
  const keepAge = settings.ledgerKeepDays * DAY_MS;
  const candidates = new Set(
    newestFirst.slice(settings.ledgerKeepChanges).filter((bundle) => nowMs - bundle.closedAt > keepAge)
  );
  const fullFloor = Math.min(
    KEEP_FULL_LANE_BUNDLES_MIN,
    newestFirst.filter((bundle) => bundle.full).length
  );
  let keptFull = newestFirst.filter((bundle) => bundle.full && !candidates.has(bundle)).length;
  for (const bundle of newestFirst) {
    if (keptFull >= fullFloor) break;
    if (bundle.full && candidates.has(bundle)) {
      candidates.delete(bundle);
      keptFull += 1;
    }
  }
  return newestFirst.filter((bundle) => candidates.has(bundle)).reverse();
}
function sessionFilesToRemove(projectRoot, bundles, settings, context, refused) {
  const groups = /* @__PURE__ */ new Map();
  for (const { dir, idOf } of SESSION_FILE_DIRS) {
    for (const entry of readEntries(projectRoot, dir)) {
      const path = `${dir}/${entry.name}`;
      const id = idOf(entry.name);
      if (!SAFE_SESSION_FILE_ID.test(id)) {
        refused.push({ path, reason: "unsafe-session-id" });
        continue;
      }
      const check = checkPaqadPath(projectRoot, path);
      if (!check.ok) {
        refused.push({ path, reason: check.reason });
        continue;
      }
      if (check.kind !== "file") continue;
      groups.set(id, [
        ...groups.get(id) ?? [],
        { path, mtimeMs: check.mtimeMs, bytes: check.bytes }
      ]);
    }
  }
  const keepAge = settings.sessionKeepDays * DAY_MS;
  const items = [];
  for (const [id, files] of [...groups].sort(([a], [b]) => compareText(a, b))) {
    const holds = bundles.heldBySession.get(id) ?? [];
    if (holds.some((name) => bundles.open.has(name))) continue;
    if (judgeHeartbeat(readHeartbeat(projectRoot, id), context) !== "gone") continue;
    const newest = Math.max(...files.map((file) => file.mtimeMs));
    if (!(context.now - newest > keepAge)) continue;
    const sorted = [...files].sort((a, b) => compareText(a.path, b.path));
    items.push(
      ...sorted.map((file) => ({
        kind: "session-file",
        path: file.path,
        bytes: file.bytes
      }))
    );
  }
  return items;
}
function guarded(paths, git, refused) {
  const untracked = paths.filter((path) => {
    if (!git.isTracked(path)) return true;
    refused.push({ path, reason: "tracked" });
    return false;
  });
  const ignored = git.ignoredOf(untracked);
  const allowed = /* @__PURE__ */ new Set();
  for (const path of untracked) {
    if (ignored.has(path)) allowed.add(path);
    else refused.push({ path, reason: "not-ignored" });
  }
  return allowed;
}
function emptyPlan(blocked, refused = []) {
  return { blocked, items: [], refused, bytes: 0 };
}
function ulidTimeMs(change) {
  let ms = 0;
  for (const char of change.slice(0, ULID_TIME_CHARS)) {
    const value = CROCKFORD.indexOf(char);
    if (value === -1) return null;
    ms = ms * 32 + value;
  }
  return change.length > ULID_TIME_CHARS ? ms : null;
}
function readOtherWorktrees(others) {
  return (others?.roots ?? []).map((root) => ({ root, bundles: readBundles(root, []) }));
}
function runningAnywhere(projectRoot, bundles, others, context) {
  const own = runningLane(projectRoot, bundles, context);
  if (own !== null) return own;
  for (const other of others) {
    const running = runningLane(other.root, other.bundles, context);
    if (running !== null) return `${running} in the work tree ${other.root}`;
  }
  return null;
}
function changeKeys(dirs) {
  return new Set([...dirs].map((dir) => featureChangeKey(dir)));
}
function checkpointRefsToRemove(refs, everyTree, ownersKnown, settings, nowMs) {
  const open = /* @__PURE__ */ new Set();
  const closed = /* @__PURE__ */ new Set();
  for (const bundles of everyTree) {
    for (const key of changeKeys(bundles.open)) open.add(key);
    for (const key of changeKeys(bundles.closed.map((bundle) => bundle.dir))) closed.add(key);
  }
  const keepAge = settings.ledgerKeepDays * DAY_MS;
  return [...refs].sort((a, b) => compareText(a.ref, b.ref)).filter((ref) => {
    if (open.has(ref.change)) return false;
    if (closed.has(ref.change)) return true;
    if (!ownersKnown) return false;
    const born = ulidTimeMs(ref.change);
    if (born === null) return false;
    const newest = Math.max(born, ref.committed_at ?? Number.NEGATIVE_INFINITY);
    return nowMs - newest > keepAge;
  });
}
function planPrune(projectRoot, options = {}) {
  const nowMs = (options.now ?? Date.now)();
  const settings = options.settings ?? resolveHousekeepingSettings(projectRoot, options.env);
  const context = localLivenessContext(nowMs, options.liveness);
  const refused = [];
  if (!existsSync(join(projectRoot, PATHS.AGENCY_DIR))) return emptyPlan(null);
  const bundles = readBundles(projectRoot, refused);
  const others = (options.worktrees ?? gitOtherWorktrees)(projectRoot);
  const otherBundles = readOtherWorktrees(others);
  const running = runningAnywhere(projectRoot, bundles, otherBundles, context);
  if (running !== null) return emptyPlan(`a lane is running: ${running}`);
  const git = readGitGuard(projectRoot);
  if (git === null) return emptyPlan("git could not list the tracked files under .paqad/");
  const sessionItems = sessionFilesToRemove(projectRoot, bundles, settings, context, refused);
  const removedBundles = settings.prunesBundles ? bundlesToRemove(bundles, settings, nowMs) : [];
  const bundleItems = [];
  for (const bundle of removedBundles) {
    const path = `${PATHS.FEATURE_EVIDENCE_DIR}/${bundle.dir}`;
    const check = checkPaqadPath(projectRoot, path);
    if (check.ok) bundleItems.push({ kind: "bundle", path, bytes: check.bytes });
    else refused.push({ path, reason: check.reason });
  }
  const candidates = [...sessionItems, ...bundleItems];
  const allowed = guarded(
    candidates.map((item) => item.path),
    git,
    refused
  );
  const items = candidates.filter((item) => allowed.has(item.path));
  const refs = (options.checkpoints ?? NO_CHECKPOINT_REFS).list(projectRoot);
  const ownersKnown = others !== null && others.unreadable.length === 0;
  const everyTree = [bundles, ...otherBundles.map((other) => other.bundles)];
  for (const ref of checkpointRefsToRemove(refs, everyTree, ownersKnown, settings, nowMs)) {
    items.push({ kind: "checkpoint-ref", path: ref.ref, bytes: 0 });
  }
  return {
    blocked: null,
    items,
    refused,
    bytes: items.reduce((sum, item) => sum + item.bytes, 0)
  };
}
function countItems(items) {
  return {
    session_files: items.filter((item) => item.kind === "session-file").length,
    bundles: items.filter((item) => item.kind === "bundle").length,
    checkpoint_refs: items.filter((item) => item.kind === "checkpoint-ref").length
  };
}
function resultOf(options, status, reason, items, refused, remaining) {
  return {
    origin: options.origin,
    dry_run: options.dryRun === true,
    status,
    reason,
    items,
    counts: countItems(items),
    bytes: items.reduce((sum, item) => sum + item.bytes, 0),
    refused,
    remaining
  };
}
function pruneLogLine(result, at) {
  const parts = [
    `${at.toISOString()} ${result.origin}${result.dry_run ? " dry-run" : ""}: ${result.status}`,
    `session_files=${result.counts.session_files}`,
    `bundles=${result.counts.bundles}`,
    `checkpoint_refs=${result.counts.checkpoint_refs}`,
    `bytes=${result.bytes}`,
    `refused=${result.refused.length}`,
    `remaining=${result.remaining}`
  ];
  if (result.reason !== null) parts.push(`reason=${JSON.stringify(result.reason)}`);
  return parts.join(" ");
}
function writeLogLine(projectRoot, result, at) {
  try {
    const path = join(projectRoot, PATHS.HOUSEKEEPING_LOG);
    mkdirSync2(dirname(path), { recursive: true });
    appendFileSync(path, `${pruneLogLine(result, at)}
`);
  } catch {
  }
}
function removeItem(projectRoot, item, store) {
  if (item.kind === "checkpoint-ref") {
    return store.remove(projectRoot, item.path) ? { removed: true, bytes: 0 } : { removed: false, reason: "ref-kept" };
  }
  return removePaqadPath(projectRoot, item.path);
}
function executePlan(projectRoot, options, plan, lock) {
  const clock = options.clock ?? Date.now;
  const started = clock();
  const budget = options.budgetMs ?? (options.origin === "housekeeping" ? HOUSEKEEPING_BUDGET_MS : Number.POSITIVE_INFINITY);
  const store = options.checkpoints ?? NO_CHECKPOINT_REFS;
  const removed = [];
  const refused = [...plan.refused];
  let done = 0;
  for (const item of plan.items) {
    if (clock() - started >= budget) {
      return resultOf(
        options,
        "stopped",
        "time budget used; the rest goes next time",
        removed,
        refused,
        plan.items.length - done
      );
    }
    try {
      lock.assertHeld();
    } catch (error) {
      return resultOf(
        options,
        "stopped",
        error.message,
        removed,
        refused,
        plan.items.length - done
      );
    }
    const outcome = removeItem(projectRoot, item, store);
    done += 1;
    if (outcome.removed) removed.push({ ...item, bytes: outcome.bytes });
    else refused.push({ path: item.path, reason: outcome.reason });
  }
  return resultOf(options, "done", null, removed, refused, 0);
}
function runPrune(projectRoot, options) {
  const at = new Date((options.now ?? Date.now)());
  const result = pruneOnce(projectRoot, options);
  if (existsSync(join(projectRoot, PATHS.AGENCY_DIR))) writeLogLine(projectRoot, result, at);
  return result;
}
function pruneOnce(projectRoot, options) {
  if (!existsSync(join(projectRoot, PATHS.AGENCY_DIR))) {
    return resultOf(options, "done", null, [], [], 0);
  }
  const settings = options.settings ?? resolveHousekeepingSettings(projectRoot, options.env);
  const planOptions = { ...options, settings };
  if (options.origin === "housekeeping" && !settings.enabled) {
    return resultOf(options, "disabled", "housekeeping.enabled is off", [], [], 0);
  }
  if (options.dryRun === true) {
    const plan = planPrune(projectRoot, planOptions);
    return resultOf(
      options,
      plan.blocked === null ? "done" : "blocked",
      plan.blocked,
      plan.items,
      plan.refused,
      0
    );
  }
  const lock = takeHousekeepingLock(projectRoot);
  if (lock === null) {
    return resultOf(options, "busy", "another prune or housekeeping run holds the lock", [], [], 0);
  }
  try {
    const plan = planPrune(projectRoot, planOptions);
    if (plan.blocked !== null) {
      return resultOf(options, "blocked", plan.blocked, [], plan.refused, 0);
    }
    return executePlan(projectRoot, { ...options, settings }, plan, lock);
  } catch (error) {
    return resultOf(
      options,
      "stopped",
      error instanceof Error ? error.message : String(error),
      [],
      [],
      0
    );
  } finally {
    lock.release();
  }
}
function housekeepingWorker(projectRoot, cliPath) {
  return {
    modulePath: cliPath,
    args: ["prune", "--housekeeping", "--project-root", resolve(projectRoot)],
    cwd: tmpdir()
  };
}
function scheduleHousekeeping(projectRoot, cliPath, deps = {}) {
  const now = deps.now ?? Date.now;
  if (!resolveHousekeepingSettings(projectRoot, deps.env ?? process.env).enabled) {
    return { started: false, reason: "disabled" };
  }
  const marker = join(projectRoot, PATHS.HOUSEKEEPING_MARKER);
  if (shouldDebounce(marker, HOUSEKEEPING_INTERVAL_MS, now)) {
    return { started: false, reason: "debounced" };
  }
  touchMarker(marker, now);
  (deps.spawnWorker ?? spawnDetachedWorker)(housekeepingWorker(projectRoot, cliPath));
  return { started: true };
}

export {
  shouldDebounce,
  touchMarker,
  triggerRefresh,
  HOUSEKEEPING_BUDGET_MS,
  HOUSEKEEPING_INTERVAL_MS,
  KEEP_FULL_LANE_BUNDLES_MIN,
  NO_CHECKPOINT_REFS,
  gitOtherWorktrees,
  planPrune,
  pruneLogLine,
  runPrune,
  housekeepingWorker,
  scheduleHousekeeping
};
