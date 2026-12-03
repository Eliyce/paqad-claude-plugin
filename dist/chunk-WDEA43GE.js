import { createRequire as __paqadCreateRequire } from 'module'; const require = __paqadCreateRequire(import.meta.url);
import {
  HEARTBEAT_SCHEMA,
  HEARTBEAT_WINDOW_MS,
  judgeHeartbeat,
  parseHeartbeat,
  pidIsRunning
} from "./chunk-MTQ7EYVG.js";
import {
  HUD_HEARTBEAT_SUFFIX,
  hudHeartbeatPath,
  safeSessionId,
  writeFileAtomic
} from "./chunk-DG47UECF.js";
import {
  execaSync
} from "./chunk-X4FRGXZ2.js";
import {
  acquireOwnedFileLock
} from "./chunk-EWSUQW5Z.js";
import {
  isAbsolute,
  join,
  normalize
} from "./chunk-CHKUF7O2.js";
import {
  PATHS
} from "./chunk-7Q6EAGLN.js";
import {
  init_esm_shims
} from "./chunk-ALT4ZLQ4.js";

// src/health/heartbeat-files.ts
init_esm_shims();
import { lstatSync as lstatSync2, readdirSync as readdirSync2, readFileSync as readFileSync2 } from "fs";
import { homedir as homedir2 } from "os";
import { join as join3 } from "path";

// src/core/fs/paqad-remove.ts
init_esm_shims();
import { lstatSync, readdirSync, realpathSync, rmSync, unlinkSync } from "fs";
var SAFE_SESSION_FILE_ID = /^[A-Za-z0-9_-][A-Za-z0-9._-]{0,127}$/;
var HOUSEKEEPING_LOCK_STALE_MS = 6e4;
function segmentsOf(relPath) {
  if (relPath.includes("\0")) return null;
  const normalized = relPath.replaceAll("\\", "/");
  if (isAbsolute(normalized)) return null;
  const parts = normalized.split("/");
  if (parts.length < 2 || parts[0] !== PATHS.AGENCY_DIR) return null;
  if (parts.some((part) => part === "" || part === "." || part === "..")) return null;
  return parts;
}
function measureTree(dir) {
  let total = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      const inner = measureTree(path);
      if (inner === null) return null;
      total += inner;
    } else if (entry.isFile()) {
      total += lstatSync(path).size;
    } else {
      return null;
    }
  }
  return total;
}
function missingError(error) {
  const code = error.code;
  return code === "ENOENT" || code === "ENOTDIR";
}
function checkPaqadPath(projectRoot, relPath) {
  const parts = segmentsOf(relPath);
  if (parts === null) return { ok: false, reason: "outside" };
  let current;
  try {
    current = normalize(realpathSync(projectRoot));
  } catch {
    return { ok: false, reason: "missing" };
  }
  let stat;
  for (const part of parts) {
    current = join(current, part);
    try {
      stat = lstatSync(current);
    } catch (error) {
      return { ok: false, reason: missingError(error) ? "missing" : "unreadable" };
    }
    if (stat.isSymbolicLink()) return { ok: false, reason: "symlink" };
  }
  const found = stat;
  const mtimeMs = found.mtimeMs;
  if (found.isFile()) return { ok: true, abs: current, bytes: found.size, mtimeMs, kind: "file" };
  if (!found.isDirectory()) return { ok: false, reason: "special" };
  let bytes;
  try {
    bytes = measureTree(current);
  } catch {
    return { ok: false, reason: "unreadable" };
  }
  if (bytes === null) return { ok: false, reason: "symlink" };
  return { ok: true, abs: current, bytes, mtimeMs, kind: "directory" };
}
function removePaqadPath(projectRoot, relPath) {
  const check = checkPaqadPath(projectRoot, relPath);
  if (!check.ok) return { removed: false, reason: check.reason };
  try {
    if (check.kind === "file") unlinkSync(check.abs);
    else rmSync(check.abs, { recursive: true });
  } catch {
    return { removed: false, reason: "unreadable" };
  }
  return { removed: true, bytes: check.bytes };
}
function takeHousekeepingLock(projectRoot) {
  try {
    return acquireOwnedFileLock(join(projectRoot, PATHS.HOUSEKEEPING_LOCK), {
      timeoutMs: 0,
      staleMs: HOUSEKEEPING_LOCK_STALE_MS
    });
  } catch {
    return null;
  }
}

// src/health/heartbeat-identity.ts
init_esm_shims();
import { randomBytes } from "crypto";
import { chmodSync, mkdirSync, readFileSync, writeFileSync } from "fs";
import { homedir, uptime } from "os";
import { join as join2 } from "path";
var HOST_ID_RELATIVE = join2(".paqad-ai", "host-id");
var SHELL_NAMES = ["sh", "bash", "zsh", "dash", "fish", "cmd", "powershell", "pwsh"];
var HOST_ID_PATTERN = /^[0-9a-f]{32,128}$/;
var MAX_HOPS = 8;
var LOOKUP_TIMEOUT_MS = 3e3;
var BOOT_ROUND_MS = 6e4;
function validPid(value) {
  return typeof value === "number" && Number.isInteger(value) && value > 0;
}
function runQuiet(file, args) {
  try {
    const result = execaSync(file, args, {
      reject: false,
      timeout: LOOKUP_TIMEOUT_MS,
      windowsHide: true,
      stdin: "ignore"
    });
    return result.exitCode === 0 && typeof result.stdout === "string" ? result.stdout : null;
  } catch {
    return null;
  }
}
function trimmed(text) {
  const value = typeof text === "string" ? text.trim() : "";
  return value === "" ? null : value;
}
function readBootId(sources = {}) {
  const platform = sources.platform ?? process.platform;
  const run = sources.run ?? runQuiet;
  try {
    if (platform === "linux") {
      const read = sources.readFile ?? ((path) => readFileSync(path, "utf8"));
      return trimmed(read("/proc/sys/kernel/random/boot_id"));
    }
    if (platform === "darwin") return trimmed(run("sysctl", ["-n", "kern.bootsessionuuid"]));
    if (platform === "win32") {
      const now = (sources.now ?? Date.now)();
      const up = (sources.uptimeSeconds ?? uptime)();
      if (!Number.isFinite(up) || up < 0) return null;
      const boot = Math.round((now - up * 1e3) / BOOT_ROUND_MS) * BOOT_ROUND_MS;
      return `boot-${new Date(boot).toISOString()}`;
    }
  } catch {
  }
  return null;
}
var cachedBootId;
function currentBootId() {
  if (cachedBootId === void 0) cachedBootId = readBootId();
  return cachedBootId;
}
function hostIdPath(home = homedir()) {
  return join2(home, HOST_ID_RELATIVE);
}
function readHostId(home = homedir()) {
  try {
    const text = readFileSync(hostIdPath(home), "utf8").trim();
    return HOST_ID_PATTERN.test(text) ? text : null;
  } catch {
    return null;
  }
}
function ensureHostId(home = homedir()) {
  const known = readHostId(home);
  if (known !== null) return known;
  const path = hostIdPath(home);
  const id = randomBytes(16).toString("hex");
  try {
    mkdirSync(join2(home, ".paqad-ai"), { recursive: true });
    try {
      writeFileSync(path, `${id}
`, { encoding: "utf8", flag: "wx", mode: 384 });
      return id;
    } catch (error) {
      if (error.code !== "EEXIST") throw error;
    }
    const raced = readHostId(home);
    if (raced !== null) return raced;
    writeFileSync(path, `${id}
`, { encoding: "utf8", mode: 384 });
    chmodSync(path, 384);
    return id;
  } catch {
    return null;
  }
}
function baseName(name) {
  const last = name.split(/[\\/]/).pop() ?? "";
  return last.trim().toLowerCase().replace(/^-+/, "").replace(/\.exe$/, "");
}
function isShellName(name) {
  return SHELL_NAMES.includes(baseName(name));
}
function parseProcessLine(text) {
  const match = /^\s*(\d+)\s+(.+?)\s*$/.exec((text ?? "").split(/\r?\n/).find(Boolean) ?? "");
  if (!match) return null;
  const ppid = Number(match[1]);
  return validPid(ppid) || ppid === 0 ? { ppid, name: match[2] } : null;
}
function systemProcessLookup(platform = process.platform, run = runQuiet) {
  return (pid) => {
    if (!validPid(pid)) return null;
    if (platform === "win32") {
      return parseProcessLine(
        run("powershell", [
          "-NoProfile",
          "-NonInteractive",
          "-Command",
          `$p = Get-CimInstance Win32_Process -Filter "ProcessId=${pid}"; if ($p) { "$($p.ParentProcessId) $($p.Name)" }`
        ])
      );
    }
    return parseProcessLine(run("ps", ["-o", "ppid=", "-o", "comm=", "-p", String(pid)]));
  };
}
function agentPid(env = process.env, sources = {}) {
  const claimed = Number(String(env.CLAUDE_PID ?? "").trim());
  if (String(env.CLAUDE_PID ?? "").trim() !== "" && validPid(claimed)) return claimed;
  const lookup = sources.lookup ?? systemProcessLookup();
  let pid = sources.ppid ?? process.ppid;
  if (!validPid(pid)) return null;
  for (let hop = 0; hop < MAX_HOPS; hop += 1) {
    const info = lookup(pid);
    if (info === null || !isShellName(info.name)) return pid;
    if (!validPid(info.ppid) || info.ppid === 1 || info.ppid === pid) return pid;
    pid = info.ppid;
  }
  return pid;
}

// src/health/heartbeat-files.ts
var SWEEPABLE_NAME = /^[A-Za-z0-9_-][A-Za-z0-9._-]*\.live$/;
function validPid2(value) {
  return typeof value === "number" && Number.isInteger(value) && value > 0;
}
function readHeartbeatFile(path) {
  let text;
  try {
    text = readFileSync2(path, "utf8");
  } catch {
    return null;
  }
  return parseHeartbeat(text);
}
function readHeartbeat(projectRoot, sessionId) {
  return readHeartbeatFile(hudHeartbeatPath(projectRoot, sessionId));
}
function localLivenessContext(now = Date.now(), overrides = {}, home = homedir2()) {
  return {
    now,
    bootId: "bootId" in overrides ? overrides.bootId ?? null : currentBootId(),
    hostId: "hostId" in overrides ? overrides.hostId ?? null : readHostId(home),
    pidAlive: overrides.pidAlive ?? pidIsRunning
  };
}
function heartbeatVerdict(projectRoot, sessionId, now = Date.now(), overrides = {}) {
  if (typeof sessionId !== "string" || sessionId.trim() === "") return "gone";
  return judgeHeartbeat(
    readHeartbeat(projectRoot, sessionId),
    localLivenessContext(now, overrides)
  );
}
function heartbeatAlive(projectRoot, sessionId, now = Date.now(), overrides = {}) {
  return heartbeatVerdict(projectRoot, sessionId, now, overrides) === "alive";
}
function identityIsCurrent(previous, bootId, hostId, pidAlive) {
  if (previous === null || !validPid2(previous.pid)) return false;
  if (bootId === null || hostId === null) return false;
  if (previous.boot_id !== bootId || previous.host_id !== hostId) return false;
  try {
    return pidAlive(previous.pid);
  } catch {
    return false;
  }
}
function recordHookHeartbeat(projectRoot, sessionId, options = {}) {
  if (typeof sessionId !== "string" || sessionId.trim() === "") return null;
  const path = hudHeartbeatPath(projectRoot, sessionId);
  const previous = readHeartbeatFile(path);
  const bootId = "bootId" in options ? options.bootId ?? null : currentBootId();
  const hostId = "hostId" in options ? options.hostId ?? null : ensureHostId(options.home);
  const pidAlive = options.pidAlive ?? pidIsRunning;
  if (options.force !== true && identityIsCurrent(previous, bootId, hostId, pidAlive)) return null;
  const pid = "pid" in options ? options.pid ?? null : agentPid(options.env ?? process.env, { ppid: options.ppid, lookup: options.lookup });
  const kept = { ...previous };
  delete kept.pid;
  delete kept.boot_id;
  delete kept.host_id;
  const next = {
    ...kept,
    schema: HEARTBEAT_SCHEMA,
    session_id: sessionId,
    ...validPid2(pid) ? { pid } : {},
    ...bootId !== null ? { boot_id: bootId } : {},
    ...hostId !== null ? { host_id: hostId } : {}
  };
  writeFileAtomic(path, `${JSON.stringify(next)}
`);
  return next;
}
function writtenWithinWindow(path, now) {
  let mtimeMs;
  try {
    mtimeMs = lstatSync2(path).mtimeMs;
  } catch {
    return true;
  }
  return now - mtimeMs < HEARTBEAT_WINDOW_MS;
}
function awaitingFirstBeat(record, context) {
  if (record === null || typeof record.written_at === "string" || !validPid2(record.pid)) {
    return false;
  }
  if (typeof record.boot_id !== "string" || typeof record.host_id !== "string") return false;
  if (record.boot_id !== context.bootId || record.host_id !== context.hostId) return false;
  try {
    return context.pidAlive(record.pid);
  } catch {
    return true;
  }
}
function sweepGoneHeartbeats(projectRoot, currentSessionId, now = Date.now(), overrides = {}) {
  const dir = join3(projectRoot, PATHS.HUD_DIR);
  let entries;
  try {
    entries = readdirSync2(dir, { withFileTypes: true });
  } catch {
    return [];
  }
  const own = typeof currentSessionId === "string" && currentSessionId.trim() !== "" ? `${safeSessionId(currentSessionId)}${HUD_HEARTBEAT_SUFFIX}` : null;
  const lock = takeHousekeepingLock(projectRoot);
  if (lock === null) return [];
  const context = localLivenessContext(now, overrides);
  const removed = [];
  try {
    for (const entry of entries) {
      if (!entry.isFile() || !SWEEPABLE_NAME.test(entry.name) || entry.name === own) continue;
      const path = join3(dir, entry.name);
      if (writtenWithinWindow(path, context.now)) continue;
      const record = readHeartbeatFile(path);
      if (awaitingFirstBeat(record, context)) continue;
      if (judgeHeartbeat(record, context) !== "gone") continue;
      if (removePaqadPath(projectRoot, `${PATHS.HUD_DIR}/${entry.name}`).removed) {
        removed.push(entry.name);
      }
    }
  } finally {
    lock.release();
  }
  return removed.sort();
}

export {
  SAFE_SESSION_FILE_ID,
  checkPaqadPath,
  removePaqadPath,
  takeHousekeepingLock,
  readHeartbeatFile,
  readHeartbeat,
  localLivenessContext,
  heartbeatVerdict,
  heartbeatAlive,
  recordHookHeartbeat,
  sweepGoneHeartbeats
};
