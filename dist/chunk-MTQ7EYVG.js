import { createRequire as __paqadCreateRequire } from 'module'; const require = __paqadCreateRequire(import.meta.url);
import {
  processIsGone
} from "./chunk-EWSUQW5Z.js";
import {
  init_esm_shims
} from "./chunk-ALT4ZLQ4.js";

// src/health/heartbeat-liveness.ts
init_esm_shims();
var HEARTBEAT_SCHEMA = "paqad.heartbeat/1";
var HEARTBEAT_WINDOW_MS = 12e4;
function pidIsRunning(pid) {
  return !processIsGone(pid);
}
function isRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function filled(value) {
  return typeof value === "string" && value.trim() !== "";
}
function validPid(value) {
  return typeof value === "number" && Number.isInteger(value) && value > 0;
}
function parseHeartbeat(text) {
  if (text === null) return null;
  try {
    const value = JSON.parse(text);
    return isRecord(value) ? value : null;
  } catch {
    return null;
  }
}
function sameMachineAndBoot(record, context) {
  return filled(record.host_id) && filled(record.boot_id) && record.host_id === context.hostId && record.boot_id === context.bootId;
}
function pidStillRuns(pid, context) {
  try {
    return context.pidAlive(pid);
  } catch {
    return true;
  }
}
function judgeHeartbeat(record, context) {
  if (!isRecord(record) || typeof record.written_at !== "string") return "gone";
  const at = Date.parse(record.written_at);
  if (!Number.isFinite(at)) return "gone";
  const age = context.now - at;
  if (age < 0 || age > HEARTBEAT_WINDOW_MS) return "gone";
  if (!sameMachineAndBoot(record, context) || !validPid(record.pid)) return "alive";
  return pidStillRuns(record.pid, context) ? "alive" : "gone";
}
var HEARTBEAT_JSON_SCHEMA = {
  type: "object",
  required: ["schema", "session_id"],
  properties: {
    schema: { type: "string", const: HEARTBEAT_SCHEMA },
    session_id: { type: "string", minLength: 1 },
    written_at: {
      type: "string",
      pattern: "^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}(\\.\\d+)?Z$",
      description: "When the plugin last beat, ISO-8601 UTC. Absent until the first beat; a heartbeat with no written_at is not alive."
    },
    pid: {
      type: "integer",
      minimum: 1,
      description: "The coding agent's own process id on the machine and boot named below."
    },
    boot_id: {
      type: "string",
      minLength: 1,
      description: "The machine's current boot, so a process id reused after a restart is not taken for the old one."
    },
    host_id: {
      type: "string",
      minLength: 1,
      description: "A stable random id for the machine; it is not derived from any hardware or network name."
    }
  }
};

export {
  HEARTBEAT_SCHEMA,
  HEARTBEAT_WINDOW_MS,
  pidIsRunning,
  parseHeartbeat,
  judgeHeartbeat,
  HEARTBEAT_JSON_SCHEMA
};
