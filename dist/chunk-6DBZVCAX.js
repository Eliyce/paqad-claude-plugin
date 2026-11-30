import { createRequire as __paqadCreateRequire } from 'module'; const require = __paqadCreateRequire(import.meta.url);
import {
  renameWithRetrySync
} from "./chunk-DZSC6KCZ.js";
import {
  PATHS
} from "./chunk-OIZMTBKP.js";
import {
  init_esm_shims
} from "./chunk-G5ZPBAMA.js";

// src/hud/files.ts
init_esm_shims();
import { mkdirSync, rmSync, writeFileSync } from "fs";
import { dirname, join } from "path";
function safeSessionId(sessionId) {
  return sessionId.replace(/[^A-Za-z0-9._-]/g, "_").replace(/^\.+/, "_") || "unknown";
}
function hudSnapshotPath(projectRoot, sessionId) {
  return join(projectRoot, PATHS.HUD_DIR, `${safeSessionId(sessionId)}.json`);
}
var HUD_HEARTBEAT_SUFFIX = ".live";
function hudHeartbeatPath(projectRoot, sessionId) {
  return join(projectRoot, PATHS.HUD_DIR, `${safeSessionId(sessionId)}${HUD_HEARTBEAT_SUFFIX}`);
}
function hudReceiptPath(projectRoot, sessionId) {
  return join(projectRoot, PATHS.HUD_DIR, `${safeSessionId(sessionId)}.receipt.md`);
}
function hudVerdictPath(projectRoot, sessionId) {
  return join(projectRoot, PATHS.HUD_DIR, `${safeSessionId(sessionId)}.verdict.json`);
}
function hudVerdictAgreementPath(projectRoot, sessionId) {
  return join(projectRoot, PATHS.HUD_DIR, `${safeSessionId(sessionId)}.verdict-agreement.json`);
}
var HUD_COST_CACHE_SUFFIX = ".cost-cache.json";
function hudCostCachePath(projectRoot, sessionId) {
  return join(projectRoot, PATHS.HUD_DIR, `${safeSessionId(sessionId)}${HUD_COST_CACHE_SUFFIX}`);
}
var tempSeq = 0;
function writeFileAtomic(target, content) {
  mkdirSync(dirname(target), { recursive: true });
  tempSeq = (tempSeq + 1) % Number.MAX_SAFE_INTEGER;
  const temp = `${target}.tmp-${process.pid}-${tempSeq}`;
  try {
    writeFileSync(temp, content, "utf8");
    renameWithRetrySync(temp, target);
  } catch (error) {
    rmSync(temp, { force: true });
    throw error;
  }
}
function hudLastBlockPath(projectRoot, sessionId) {
  return join(projectRoot, PATHS.HUD_DIR, `${safeSessionId(sessionId)}.last-block.json`);
}
function hudUsageStopPath(projectRoot, sessionId) {
  return join(projectRoot, PATHS.HUD_DIR, `${safeSessionId(sessionId)}.usage-stop.json`);
}

export {
  safeSessionId,
  hudSnapshotPath,
  HUD_HEARTBEAT_SUFFIX,
  hudHeartbeatPath,
  hudReceiptPath,
  hudVerdictPath,
  hudVerdictAgreementPath,
  HUD_COST_CACHE_SUFFIX,
  hudCostCachePath,
  writeFileAtomic,
  hudLastBlockPath,
  hudUsageStopPath
};
