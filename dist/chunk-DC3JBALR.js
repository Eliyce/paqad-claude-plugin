import { createRequire as __paqadCreateRequire } from 'module'; const require = __paqadCreateRequire(import.meta.url);
import {
  heartbeatAlive
} from "./chunk-WDEA43GE.js";
import {
  appendHooksLog
} from "./chunk-OJEFCP53.js";
import {
  hudUsageStopPath,
  safeSessionId,
  writeFileAtomic
} from "./chunk-DG47UECF.js";
import {
  checkpointRefName,
  currentFeature,
  diffSinceCheckpoint,
  readCheckpoint,
  readFeatureStageUnit,
  resolveFeatureRef
} from "./chunk-TZLSNJGY.js";
import {
  withFileLockSync
} from "./chunk-EWSUQW5Z.js";
import {
  STAGE_EVIDENCE_STAGES,
  isBundleClosed,
  listFeatureDirs
} from "./chunk-S3YJRHDW.js";
import {
  rowRecordedAt
} from "./chunk-RQG4XZAH.js";
import {
  featureChangeKey,
  featureFilePath
} from "./chunk-67Y3GIWC.js";
import {
  PATHS
} from "./chunk-7Q6EAGLN.js";
import {
  init_esm_shims
} from "./chunk-ALT4ZLQ4.js";

// src/stage-evidence/usage-stop.ts
init_esm_shims();
import { createHash } from "crypto";
import { mkdirSync, readFileSync, readdirSync } from "fs";
import { dirname, join } from "path";
var USAGE_STOP_SCHEMA = "paqad.usage-stop/1";
var USAGE_STOP_SUFFIX = ".usage-stop.json";
var USAGE_LIMIT_ERROR = "rate_limit";
var USAGE_LIMIT_HEADLINE = "Paused by usage limit";
var CONTINUE_PROMPT = "continue paqad";
var CONTINUE_COMMAND = "paqad-ai resume --continue";
var RESET_NOT_REPORTED = "reset time not reported";
var AUTO_RESUME_FIRED = "quota_auto_resume_fired";
var AUTO_RESUME_STALE = "quota_auto_resume_stale";
var AUTO_RESUME_DISABLED = "quota_auto_resume_disabled";
var AUTO_RESUME_NOTIFICATIONS = [
  AUTO_RESUME_FIRED,
  AUTO_RESUME_STALE,
  AUTO_RESUME_DISABLED
];
var DIFF_LIST_LIMIT = 20;
var DIFF_DEADLINE_MS = 15e3;
var WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
var EMPTY_FILE = {
  schema: USAGE_STOP_SCHEMA,
  stop: null,
  cleared_at: null,
  continued: null,
  pending_context: null
};
function readStopFailure(raw) {
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { kind: "unreadable" };
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return { kind: "unreadable" };
  const error = parsed.error;
  if (typeof error !== "string") return { kind: "unreadable" };
  return error === USAGE_LIMIT_ERROR ? { kind: "usage-limit" } : { kind: "other-error", error };
}
function isoOrNull(value) {
  if (typeof value !== "string") return null;
  const ms = Date.parse(value);
  return Number.isFinite(ms) ? new Date(ms).toISOString() : null;
}
function readStop(value) {
  if (!value || typeof value !== "object") return null;
  const stop = value;
  const stoppedAt = isoOrNull(stop.stopped_at);
  if (stop.error !== USAGE_LIMIT_ERROR || typeof stop.change !== "string" || typeof stop.stage !== "string" || stoppedAt === null) {
    return null;
  }
  return {
    error: USAGE_LIMIT_ERROR,
    change: stop.change,
    stage: stop.stage,
    stopped_at: stoppedAt,
    resets_at: isoOrNull(stop.resets_at),
    auto_resume: stop.auto_resume === true
  };
}
function readClaim(value) {
  if (!value || typeof value !== "object") return null;
  const claim = value;
  const at = isoOrNull(claim.at);
  if (typeof claim.change !== "string" || typeof claim.stage !== "string" || at === null) {
    return null;
  }
  const source = claim.source === "prompt" || claim.source === "host-auto-resume" ? claim.source : "command";
  return {
    change: claim.change,
    stage: claim.stage,
    session_id: typeof claim.session_id === "string" ? claim.session_id : "",
    at,
    source,
    base_stage: typeof claim.base_stage === "string" ? claim.base_stage : null,
    missing_checkpoint: claim.missing_checkpoint === true,
    changed_files: typeof claim.changed_files === "number" ? claim.changed_files : null,
    stage_starts: typeof claim.stage_starts === "number" && Number.isInteger(claim.stage_starts) ? claim.stage_starts : null
  };
}
function readUsageStopFile(projectRoot, sessionId) {
  let parsed;
  try {
    parsed = JSON.parse(readFileSync(hudUsageStopPath(projectRoot, sessionId), "utf8"));
  } catch {
    return { ...EMPTY_FILE };
  }
  if (!parsed || typeof parsed !== "object") return { ...EMPTY_FILE };
  const file = parsed;
  return {
    schema: USAGE_STOP_SCHEMA,
    stop: readStop(file.stop),
    cleared_at: isoOrNull(file.cleared_at),
    continued: readClaim(file.continued),
    pending_context: typeof file.pending_context === "string" ? file.pending_context : null
  };
}
function writeUsageStopFile(projectRoot, sessionId, file) {
  writeFileAtomic(hudUsageStopPath(projectRoot, sessionId), `${JSON.stringify(file, null, 2)}
`);
}
function withUsageStopLock(projectRoot, sessionId, fn) {
  const path = hudUsageStopPath(projectRoot, sessionId);
  mkdirSync(dirname(path), { recursive: true });
  return withFileLockSync(`${path}.lock`, fn, { timeoutMs: 5e3 });
}
function withContinueLock(projectRoot, change, fn) {
  const dir = join(projectRoot, PATHS.HUD_DIR);
  mkdirSync(dir, { recursive: true });
  return withFileLockSync(join(dir, `${safeSessionId(change)}.continue.lock`), fn, {
    timeoutMs: 5e3
  });
}
function usageStopSessions(projectRoot) {
  let names;
  try {
    names = readdirSync(join(projectRoot, PATHS.HUD_DIR));
  } catch {
    return [];
  }
  return names.filter((name) => name.endsWith(USAGE_STOP_SUFFIX)).map((name) => name.slice(0, -USAGE_STOP_SUFFIX.length)).sort();
}
function latestClaimOf(projectRoot, change, stage) {
  let latest = null;
  for (const sessionId of usageStopSessions(projectRoot)) {
    const claim = readUsageStopFile(projectRoot, sessionId).continued;
    if (!claim || claim.change !== change || claim.stage !== stage) continue;
    if (latest === null || Date.parse(claim.at) > Date.parse(latest.at)) latest = claim;
  }
  return latest;
}
function latestStopOf(projectRoot, change, stage) {
  let latest = null;
  for (const sessionId of usageStopSessions(projectRoot)) {
    const stop = readUsageStopFile(projectRoot, sessionId).stop;
    if (!stop || stop.change !== change || stop.stage !== stage) continue;
    if (latest === null || Date.parse(stop.stopped_at) > Date.parse(latest.stopped_at)) {
      latest = stop;
    }
  }
  return latest;
}
function stageStarts(rows, stage) {
  return rows.filter((row) => row.kind === "stage_start" && row.stage === stage).length;
}
function clearedThisRun(projectRoot, change, stage, starts) {
  for (const sessionId of usageStopSessions(projectRoot)) {
    const claim = readUsageStopFile(projectRoot, sessionId).continued;
    if (claim?.change === change && claim.stage === stage && claim.stage_starts === starts) {
      return true;
    }
  }
  return false;
}
function logUsageStop(projectRoot, line) {
  appendHooksLog(projectRoot, `usage-limit-stop: ${line}`);
}
function stageOf(row) {
  return typeof row.stage === "string" ? row.stage : null;
}
function finishedEnd(row) {
  return row.kind === "stage_end" && row.event_status !== "failed";
}
function interruptedStage(rows) {
  const open = /* @__PURE__ */ new Map();
  rows.forEach((row, index) => {
    const stage = stageOf(row);
    if (stage === null) return;
    if (row.kind === "stage_start") open.set(stage, index);
    if (row.kind === "stage_end") open.delete(stage);
  });
  let latest = null;
  for (const [stage, index] of open) {
    if (latest === null || index > latest.index) latest = { stage, index };
  }
  return latest?.stage ?? null;
}
function finishedStages(rows, interrupted) {
  const done = /* @__PURE__ */ new Set();
  for (const row of rows) {
    const stage = stageOf(row);
    if (stage !== null && finishedEnd(row) && stage !== interrupted) done.add(stage);
  }
  return STAGE_EVIDENCE_STAGES.filter((stage) => done.has(stage));
}
function stageRank(stage) {
  const rank = STAGE_EVIDENCE_STAGES.indexOf(stage);
  return rank === -1 ? Number.MAX_SAFE_INTEGER : rank;
}
function lastEndRow(rows, stage) {
  return [...rows].reverse().find((row) => finishedEnd(row) && row.stage === stage);
}
function stageEndedAfter(rows, stage, at) {
  const since = Date.parse(at);
  return rows.some((row) => {
    if (row.kind !== "stage_end" || row.stage !== stage) return false;
    const recorded = Date.parse(String(rowRecordedAt(row)));
    return Number.isFinite(recorded) && recorded >= since;
  });
}
function stageStartedAfter(rows, stage, at) {
  const since = Date.parse(at);
  return rows.some((row) => {
    if (row.kind !== "stage_start" || row.stage !== stage) return false;
    const recorded = Date.parse(String(rowRecordedAt(row)));
    return Number.isFinite(recorded) && recorded > since;
  });
}
function recordUsageStop(projectRoot, sessionId, input = {}) {
  const at = input.at ?? /* @__PURE__ */ new Date();
  const dirName = currentFeature(projectRoot, sessionId);
  if (dirName === null) return { recorded: false, reason: "no-open-change" };
  const rows = readFeatureStageUnit(projectRoot, dirName);
  const stage = interruptedStage(rows);
  if (stage === null) return { recorded: false, reason: "no-running-stage" };
  const change = featureChangeKey(dirName);
  const starts = stageStarts(rows, stage);
  return withUsageStopLock(projectRoot, sessionId, () => {
    const file = readUsageStopFile(projectRoot, sessionId);
    if (file.stop && file.stop.change === change && file.stop.stage === stage) {
      return { recorded: false, reason: "already-recorded" };
    }
    if (file.cleared_at !== null && at.getTime() <= Date.parse(file.cleared_at)) {
      return { recorded: false, reason: "older-than-clear" };
    }
    if (clearedThisRun(projectRoot, change, stage, starts)) {
      return { recorded: false, reason: "older-than-clear" };
    }
    const stop = {
      error: USAGE_LIMIT_ERROR,
      change,
      stage,
      stopped_at: at.toISOString(),
      resets_at: isoOrNull(input.resetsAt ?? null),
      auto_resume: input.autoResume !== false
    };
    writeUsageStopFile(projectRoot, sessionId, { ...file, stop, pending_context: null });
    return { recorded: true, stop };
  });
}
function markAutoResumeOff(projectRoot, sessionId) {
  return withUsageStopLock(projectRoot, sessionId, () => {
    const file = readUsageStopFile(projectRoot, sessionId);
    if (!file.stop || !file.stop.auto_resume) return false;
    writeUsageStopFile(projectRoot, sessionId, {
      ...file,
      stop: { ...file.stop, auto_resume: false }
    });
    return true;
  });
}
function takePendingContinue(projectRoot, sessionId) {
  return withUsageStopLock(projectRoot, sessionId, () => {
    const file = readUsageStopFile(projectRoot, sessionId);
    if (file.pending_context === null) return null;
    writeUsageStopFile(projectRoot, sessionId, { ...file, pending_context: null });
    return file.pending_context;
  });
}
function shownUsageStop(projectRoot, sessionId, dirName, rows) {
  const stop = readUsageStopFile(projectRoot, sessionId).stop;
  if (!stop || stop.change !== featureChangeKey(dirName)) return null;
  if (stageEndedAfter(rows, stop.stage, stop.stopped_at)) return null;
  return stop;
}
function pad(value) {
  return String(value).padStart(2, "0");
}
function formatResetTime(resetsAt, now) {
  const at = new Date(resetsAt);
  const clock = `${pad(at.getHours())}:${pad(at.getMinutes())}`;
  const sameDay = at.getFullYear() === now.getFullYear() && at.getMonth() === now.getMonth() && at.getDate() === now.getDate();
  return sameDay ? clock : `${WEEKDAYS[at.getDay()]} ${clock}`;
}
function stageWords(stage) {
  return stage.replace(/_/g, " ");
}
function usageStopNote(stop, now) {
  const action = `say "${CONTINUE_PROMPT}"`;
  const at = `at ${stageWords(stop.stage)}`;
  if (stop.resets_at === null) return `${at} \xB7 ${RESET_NOT_REPORTED} \xB7 ${action}`;
  const when = formatResetTime(stop.resets_at, now);
  if (stop.auto_resume) return `${at} \xB7 continues on its own at ${when} \xB7 or ${action}`;
  return `${at} \xB7 can continue at ${when} \xB7 ${action}`;
}
function usageStopSentence(stop, now) {
  return `${USAGE_LIMIT_HEADLINE} ${usageStopNote(stop, now)}`;
}
function readBundleFile(projectRoot, dirName, which) {
  const path = featureFilePath(dirName, which);
  let raw;
  try {
    raw = readFileSync(join(projectRoot, path), "utf8");
  } catch {
    return { path, present: false, frozen: null, sha256: null };
  }
  let frozen = null;
  if (which === "specification") {
    try {
      frozen = Boolean(JSON.parse(raw).frozen);
    } catch {
      frozen = false;
    }
  }
  return { path, present: true, frozen, sha256: createHash("sha256").update(raw).digest("hex") };
}
function previousStage(projectRoot, rows, change, stage, finished) {
  const rank = stageRank(stage);
  const before = finished.filter((done) => stageRank(done) < rank);
  const prev = before[before.length - 1];
  if (prev === void 0) return null;
  const ref = checkpointRefName(change, prev);
  const row = lastEndRow(rows, prev);
  const recorded = typeof row?.checkpoint === "string" ? row.checkpoint : null;
  const onDisk = readCheckpoint(projectRoot, change, prev);
  const checkpoint = recorded !== null && onDisk === recorded ? recorded : null;
  return { stage: prev, ref, checkpoint, missing: checkpoint === null };
}
function emptyOutcome(status, lines) {
  return {
    status,
    dir: null,
    change: null,
    stage: null,
    finished: [],
    previous: null,
    diff: null,
    spec: null,
    plan: null,
    resets_at: null,
    early: false,
    lines,
    context: null
  };
}
function alreadyResumed(projectRoot, rows, change, stage, now) {
  const claim = latestClaimOf(projectRoot, change, stage);
  if (!claim) return false;
  const stop = latestStopOf(projectRoot, change, stage);
  if (stop && Date.parse(stop.stopped_at) > Date.parse(claim.at)) return false;
  if (stageStartedAfter(rows, stage, claim.at) && claim.session_id !== "") {
    return heartbeatAlive(projectRoot, claim.session_id, now.getTime());
  }
  return true;
}
function diffLines(diff) {
  const shown = diff.slice(0, DIFF_LIST_LIMIT).map((entry) => `  ${entry.status} ${entry.path}`);
  if (diff.length > DIFF_LIST_LIMIT) shown.push(`  and ${diff.length - DIFF_LIST_LIMIT} more`);
  return shown;
}
function describe(outcome, now) {
  const stage = stageWords(outcome.stage);
  const lines = [`Continue ${outcome.dir}: restart ${stage} on the working tree as it is.`];
  lines.push(
    outcome.finished.length > 0 ? `Finished stages, not run again: ${outcome.finished.map(stageWords).join(", ")}.` : `${stage} is the first stage, so there is no earlier checkpoint.`
  );
  const previous = outcome.previous;
  if (previous?.missing) {
    lines.push(
      `The ${stageWords(previous.stage)} checkpoint ${previous.ref} is missing (pruned, removed or never written), so there is no diff: the stage restarts on the current tree.`
    );
  } else if (previous && outcome.diff !== null) {
    const count = outcome.diff.length;
    lines.push(
      count === 0 ? `No file differs from the ${stageWords(previous.stage)} checkpoint ${previous.checkpoint.slice(0, 12)}.` : `${count} file${count === 1 ? "" : "s"} differ from the ${stageWords(previous.stage)} checkpoint ${previous.checkpoint.slice(0, 12)}; they are kept as they are:`
    );
    lines.push(...diffLines(outcome.diff));
  } else if (previous) {
    lines.push(
      `paqad could not read the diff from the ${stageWords(previous.stage)} checkpoint; the stage restarts on the current tree.`
    );
  }
  for (const file of [outcome.spec, outcome.plan]) {
    lines.push(
      file.present ? `Re-read ${file.path}${file.frozen === false ? " (not frozen)" : ""} before the stage starts.` : `${file.path} is missing.`
    );
  }
  if (outcome.early && outcome.resets_at) {
    lines.push(
      `The usage limit resets at ${formatResetTime(outcome.resets_at, now)}; continuing now may stop again.`
    );
  }
  lines.push("paqad restored no file; your edits stay as they are.");
  return lines;
}
function contextFor(lines, stage) {
  return [
    `[paqad] Continue after a stop. ${lines[0]}`,
    ...lines.slice(1).map((line) => line.startsWith("  ") ? line : `[paqad] ${line}`),
    `[paqad] Run the ${stageWords(stage)} stage again (its stage begin, then its stage agent); do not run a finished stage again.`
  ].join("\n");
}
function continueLane(projectRoot, input) {
  const now = (input.now ?? (() => /* @__PURE__ */ new Date()))();
  const { sessionId } = input;
  const dirName = input.feature ? resolveFeatureRef(projectRoot, sessionId, input.feature) : currentFeature(projectRoot, sessionId) ?? stoppedChangeDir(projectRoot, sessionId) ?? inferInterruptedLane(projectRoot, now.getTime())?.dir ?? null;
  if (!dirName) {
    return emptyOutcome("no-change", ["No open change to continue in this session."]);
  }
  const change = featureChangeKey(dirName);
  if (isBundleClosed(projectRoot, dirName)) {
    return {
      ...emptyOutcome("closed", [`${dirName} is already closed; there is nothing to continue.`]),
      dir: dirName,
      change
    };
  }
  const rows = readFeatureStageUnit(projectRoot, dirName);
  const stage = interruptedStage(rows);
  if (stage === null) {
    return {
      ...emptyOutcome("nothing-to-continue", [
        `No stage of ${dirName} is interrupted; there is nothing to continue.`
      ]),
      dir: dirName,
      change
    };
  }
  const already = () => ({
    ...emptyOutcome("already-resumed", [
      `${stageWords(stage)} of ${dirName} is already resumed; paqad started no second run.`
    ]),
    dir: dirName,
    change,
    stage
  });
  if (alreadyResumed(projectRoot, rows, change, stage, now)) return already();
  const finished = finishedStages(rows, stage);
  const previous = previousStage(projectRoot, rows, change, stage, finished);
  const diff = previous && !previous.missing ? diffSinceCheckpoint(projectRoot, previous.checkpoint, DIFF_DEADLINE_MS) : null;
  const plan = {
    status: "continued",
    dir: dirName,
    change,
    stage,
    finished,
    previous,
    diff,
    spec: readBundleFile(projectRoot, dirName, "specification"),
    plan: readBundleFile(projectRoot, dirName, "plan")
  };
  const claimed = withContinueLock(projectRoot, change, () => {
    if (alreadyResumed(projectRoot, rows, change, stage, now)) return null;
    const stop = latestStopOf(projectRoot, change, stage);
    const resetsAt = stop?.resets_at ?? null;
    const outcome = {
      ...plan,
      resets_at: resetsAt,
      early: resetsAt !== null && now.getTime() < Date.parse(resetsAt)
    };
    const lines = describe(outcome, now);
    const context = contextFor(lines, stage);
    const clearedAt = now.toISOString();
    for (const other of usageStopSessions(projectRoot)) {
      if (other === safeSessionId(sessionId)) continue;
      clearStopOf(projectRoot, other, change, stage, clearedAt);
    }
    withUsageStopLock(projectRoot, sessionId, () => {
      const file = readUsageStopFile(projectRoot, sessionId);
      writeUsageStopFile(projectRoot, sessionId, {
        ...file,
        stop: null,
        cleared_at: clearedAt,
        continued: {
          change,
          stage,
          session_id: sessionId,
          at: clearedAt,
          source: input.source,
          base_stage: previous?.stage ?? null,
          missing_checkpoint: previous?.missing === true,
          changed_files: diff?.length ?? null,
          stage_starts: stageStarts(rows, stage)
        },
        pending_context: input.source === "host-auto-resume" || input.stash === true ? context : null
      });
    });
    return { ...outcome, lines, context };
  });
  if (claimed === null) return already();
  logUsageStop(
    projectRoot,
    `continued ${change}/${stage} (${input.source}); previous checkpoint ${previous ? previous.missing ? "missing" : previous.checkpoint : "none"}`
  );
  return claimed;
}
function clearStopOf(projectRoot, sessionId, change, stage, clearedAt) {
  withUsageStopLock(projectRoot, sessionId, () => {
    const file = readUsageStopFile(projectRoot, sessionId);
    if (file.stop?.change !== change || file.stop.stage !== stage) return;
    writeUsageStopFile(projectRoot, sessionId, { ...file, stop: null, cleared_at: clearedAt });
  });
}
function continueTimelineNote(claim) {
  const base = claim.base_stage === null ? null : stageWords(claim.base_stage);
  if (base === null) return "Continued after a stop from the first stage";
  if (claim.missing_checkpoint) {
    return `Continued after a stop \xB7 the ${base} checkpoint is missing, so no diff`;
  }
  if (claim.changed_files === null) return `Continued after a stop from the ${base} checkpoint`;
  const count = claim.changed_files;
  return `Continued after a stop \xB7 ${count} file${count === 1 ? "" : "s"} differ from the ${base} checkpoint`;
}
function shownContinue(projectRoot, sessionId, dirName) {
  const claim = readUsageStopFile(projectRoot, sessionId).continued;
  return claim && claim.change === featureChangeKey(dirName) ? claim : null;
}
function stoppedChangeDir(projectRoot, sessionId) {
  const stop = readUsageStopFile(projectRoot, sessionId).stop;
  return stop ? resolveFeatureRef(projectRoot, sessionId, stop.change) : null;
}
function isContinuePrompt(prompt) {
  return /^\s*continue\s+paqad\s*[.!]?\s*$/i.test(prompt);
}
function handleUsageHook(projectRoot, raw, at = /* @__PURE__ */ new Date()) {
  let payload = null;
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      payload = parsed;
    }
  } catch {
  }
  const sessionId = typeof payload?.session_id === "string" ? payload.session_id.trim() : "";
  if (payload === null || sessionId === "") return { action: "ignored", detail: null };
  const event = payload.hook_event_name;
  if (event === "StopFailure") {
    const reading = readStopFailure(raw);
    if (reading.kind !== "usage-limit") {
      return {
        action: "not-a-usage-limit",
        detail: reading.kind === "other-error" ? reading.error.slice(0, 40) : null
      };
    }
    const outcome = recordUsageStop(projectRoot, sessionId, { at });
    if (outcome.recorded) {
      logUsageStop(projectRoot, `stop recorded ${outcome.stop.change}/${outcome.stop.stage}`);
      return { action: "recorded", detail: `${outcome.stop.change}/${outcome.stop.stage}` };
    }
    return { action: "not-recorded", detail: outcome.reason };
  }
  if (event === "Notification") {
    const type = payload.notification_type;
    if (type === AUTO_RESUME_STALE || type === AUTO_RESUME_DISABLED) {
      return markAutoResumeOff(projectRoot, sessionId) ? { action: "auto-resume-off", detail: type } : { action: "ignored", detail: type };
    }
    if (type === AUTO_RESUME_FIRED) {
      const outcome = continueLane(projectRoot, {
        sessionId,
        source: "host-auto-resume",
        now: () => at
      });
      return outcome.status === "continued" ? { action: "continued", detail: `${outcome.change}/${outcome.stage}` } : { action: "not-continued", detail: outcome.status };
    }
  }
  return { action: "ignored", detail: null };
}
function promptContinueContext(projectRoot, sessionId, prompt) {
  const pending = takePendingContinue(projectRoot, sessionId);
  if (pending !== null) return pending;
  if (!isContinuePrompt(prompt)) return null;
  const outcome = continueLane(projectRoot, { sessionId, source: "prompt" });
  return outcome.context ?? outcome.lines.map((line) => `[paqad] ${line}`).join("\n");
}
function latestUsageStop(projectRoot) {
  let latest = null;
  for (const sessionId of usageStopSessions(projectRoot)) {
    const stop = readUsageStopFile(projectRoot, sessionId).stop;
    if (stop && (latest === null || stop.stopped_at > latest.stopped_at)) latest = stop;
  }
  return latest;
}
var INFER_SCAN_LIMIT = 20;
function startedBy(rows, stage) {
  const start = [...rows].reverse().find((row) => row.kind === "stage_start" && row.stage === stage);
  return String(start.session_id);
}
function lastCheckpoint(projectRoot, rows, change) {
  for (let index = rows.length - 1; index >= 0; index -= 1) {
    const row = rows[index];
    const stage = stageOf(row);
    if (!finishedEnd(row) || stage === null || typeof row.checkpoint !== "string") continue;
    if (readCheckpoint(projectRoot, change, stage) === row.checkpoint) {
      return { stage, commit: row.checkpoint };
    }
  }
  return null;
}
function inferInterruptedLane(projectRoot, now = Date.now()) {
  const dirs = listFeatureDirs(projectRoot).map((dir) => ({ dir, ulid: featureChangeKey(dir) })).sort((a, b) => Number(a.ulid < b.ulid) - Number(a.ulid > b.ulid)).slice(0, INFER_SCAN_LIMIT);
  for (const { dir } of dirs) {
    if (isBundleClosed(projectRoot, dir)) continue;
    const rows = readFeatureStageUnit(projectRoot, dir);
    const stage = interruptedStage(rows);
    if (stage === null) continue;
    const sessionId = startedBy(rows, stage);
    if (heartbeatAlive(projectRoot, sessionId, now)) continue;
    const change = featureChangeKey(dir);
    return {
      dir,
      change,
      stage,
      session_id: sessionId,
      checkpoint: lastCheckpoint(projectRoot, rows, change)
    };
  }
  return null;
}
function interruptedLaneSentence(lane) {
  const where = `${lane.dir} stopped at ${stageWords(lane.stage)} and its session is gone`;
  const from = lane.checkpoint ? `the last checkpoint is ${stageWords(lane.checkpoint.stage)} (${lane.checkpoint.commit.slice(0, 12)})` : "there is no checkpoint yet, so the stage restarts on the working tree as it is";
  return `${where}; ${from}. Say "${CONTINUE_PROMPT}", or run \`${CONTINUE_COMMAND} --feature ${lane.dir}\`.`;
}
function usageStopSessionStartText(projectRoot, now = /* @__PURE__ */ new Date()) {
  const stop = latestUsageStop(projectRoot);
  if (stop) return `[paqad] ${usageStopSentence(stop, now)}, or run \`${CONTINUE_COMMAND}\`.`;
  const lane = inferInterruptedLane(projectRoot, now.getTime());
  return lane ? `[paqad] ${interruptedLaneSentence(lane)}` : null;
}

export {
  USAGE_STOP_SCHEMA,
  USAGE_STOP_SUFFIX,
  USAGE_LIMIT_ERROR,
  USAGE_LIMIT_HEADLINE,
  CONTINUE_PROMPT,
  CONTINUE_COMMAND,
  RESET_NOT_REPORTED,
  AUTO_RESUME_FIRED,
  AUTO_RESUME_STALE,
  AUTO_RESUME_DISABLED,
  AUTO_RESUME_NOTIFICATIONS,
  readStopFailure,
  readUsageStopFile,
  logUsageStop,
  interruptedStage,
  finishedStages,
  recordUsageStop,
  markAutoResumeOff,
  takePendingContinue,
  shownUsageStop,
  formatResetTime,
  stageWords,
  usageStopNote,
  usageStopSentence,
  continueLane,
  continueTimelineNote,
  shownContinue,
  isContinuePrompt,
  handleUsageHook,
  promptContinueContext,
  latestUsageStop,
  inferInterruptedLane,
  interruptedLaneSentence,
  usageStopSessionStartText
};
