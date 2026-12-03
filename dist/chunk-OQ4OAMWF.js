import { createRequire as __paqadCreateRequire } from 'module'; const require = __paqadCreateRequire(import.meta.url);
import {
  readStageSetting
} from "./chunk-EY2IQF7V.js";
import {
  currentStageOfAgent,
  isChecksRed,
  judgeStageReport,
  resolveStageReport
} from "./chunk-V7O3THP5.js";
import {
  estimateTokens
} from "./chunk-SPJWHSGG.js";
import {
  readTranscriptUsage
} from "./chunk-DSJKLIVS.js";
import {
  judgeMustNot,
  transcriptToolUses
} from "./chunk-6ZPBMH5N.js";
import {
  endAgentRuns
} from "./chunk-QJOPAZSX.js";
import {
  extractAssistantText,
  extractMarkers
} from "./chunk-BFYZ42EP.js";
import {
  appendFeatureStageRow,
  currentFeature,
  readFeatureStageUnit
} from "./chunk-TZLSNJGY.js";
import {
  PROCESS_GROUP_ENDED_KIND,
  STAGE_AGENT_KIND,
  sha256Hex
} from "./chunk-RQG4XZAH.js";
import {
  MANDATORY_STAGE_AGENTS,
  STAGE_AGENT_STAGES,
  stageForAgentName,
  stripPluginAgentNamespace
} from "./chunk-IM4SPZYJ.js";
import {
  resolveHookSession,
  resolveSessionId
} from "./chunk-DBYPXUR6.js";
import {
  init_esm_shims
} from "./chunk-ALT4ZLQ4.js";

// src/stage-isolation/subagent-completion.ts
init_esm_shims();
import { readFileSync } from "fs";
function stageFromAgentType(agentType) {
  if (typeof agentType !== "string") {
    return null;
  }
  return stageForAgentName(stripPluginAgentNamespace(agentType));
}
function nonNegativeInt(value) {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? Math.floor(value) : null;
}
function resolveTokenCounts(payload, transcriptText) {
  const usage = payload.usage ?? void 0;
  const input = usage ? nonNegativeInt(usage.input_tokens) : null;
  const output = usage ? nonNegativeInt(usage.output_tokens) : null;
  if (input !== null && output !== null) {
    const cached = nonNegativeInt(usage?.cache_read_input_tokens) ?? nonNegativeInt(usage?.cached_input_tokens) ?? 0;
    return { tokens_input: input, tokens_cached: cached, tokens_output: output, exact: true };
  }
  const estimate = estimateTokens(transcriptText);
  return { tokens_input: estimate, tokens_cached: 0, tokens_output: 0, exact: false };
}
function readAgentTranscriptText(path) {
  try {
    return readFileSync(path, "utf8");
  } catch {
    return null;
  }
}
function resolveStageAgentTokens(payload, transcriptText) {
  const path = payload.agent_transcript_path;
  if (typeof path === "string" && path.trim() !== "") {
    const agentText = readAgentTranscriptText(path);
    const usage = readTranscriptUsage(path);
    if (agentText !== null && usage.messages.length > 0) {
      return {
        tokens_used: usage.totals.total,
        tokens_not_recarried: estimateTokens(agentText),
        exact: true
      };
    }
  }
  const counts = resolveTokenCounts(payload, transcriptText);
  return {
    tokens_used: counts.tokens_input + counts.tokens_output,
    tokens_not_recarried: estimateTokens(transcriptText),
    exact: false
  };
}
function requestedSetting(projectRoot, sessionId, stage) {
  const setting = readStageSetting(projectRoot, sessionId, stage);
  return setting ? { requested_effort: setting.effort, requested_model: setting.model } : {};
}
function agentIdField(payload) {
  return typeof payload.agent_id === "string" && payload.agent_id.trim() !== "" ? { agent_id: payload.agent_id.trim() } : {};
}
function transcriptStartedStages(payload) {
  const path = payload.agent_transcript_path;
  if (typeof path !== "string" || path.trim() === "") return [];
  const text = readAgentTranscriptText(path);
  if (text === null) return [];
  return extractMarkers(extractAssistantText(text)).filter((marker) => marker.phase === "start").map((marker) => marker.stage);
}
function ledgerStartedStages(projectRoot, dirName, agentId) {
  return readFeatureStageUnit(projectRoot, dirName).filter((row) => row.kind === "stage_start" && row.agent_id === agentId).map((row) => String(row.stage));
}
function stagesRunByAgent(projectRoot, dirName, stage, payload) {
  const agentId = agentIdField(payload).agent_id;
  const ran = /* @__PURE__ */ new Set([
    stage,
    ...transcriptStartedStages(payload),
    ...agentId ? ledgerStartedStages(projectRoot, dirName, agentId) : []
  ]);
  return STAGE_AGENT_STAGES.filter((candidate) => ran.has(candidate));
}
function agentTurns(payload) {
  const path = payload.agent_transcript_path;
  if (typeof path !== "string" || path.trim() === "") return null;
  const usage = readTranscriptUsage(path);
  return usage.messages.length > 0 ? usage.messages.length : null;
}
function turnLimitReason(stage, turns) {
  const limit = MANDATORY_STAGE_AGENTS.find((def) => def.ledgerStage === stage)?.maxTurns;
  return limit !== void 0 && turns !== null && turns >= limit ? `${stage} reached its turn limit of ${limit} and returned no report` : null;
}
function judgeStageAgentReturn(stage, payload, context) {
  const rows = readFeatureStageUnit(context.projectRoot, context.dirName);
  const agentId = agentIdField(payload).agent_id ?? null;
  const report = resolveStageReport({
    rows,
    agentId,
    payload,
    adapter: context.adapter,
    fallbackTranscript: context.fallbackTranscript
  });
  const path = payload.agent_transcript_path;
  const text = typeof path === "string" && path.trim() !== "" ? readAgentTranscriptText(path) : null;
  const violations = text === null ? [] : judgeMustNot(stage, transcriptToolUses(text));
  const current = currentStageOfAgent(
    rows,
    agentId,
    typeof payload.agent_type === "string" ? payload.agent_type : null
  ) ?? stage;
  const turns = agentTurns(payload);
  const row = report.handbackRow;
  const shared = {
    report_source: report.source,
    gate_checked: report.gateChecked,
    ...turns === null ? {} : { api_turns: turns },
    ...violations.length > 0 ? { must_not: violations } : {}
  };
  if (row) {
    return {
      ...shared,
      report_status: String(row.report_status),
      report_stated: row.report_stated === true,
      advance: row.advance === true && violations.length === 0,
      decision: typeof row.decision === "string" ? row.decision : null,
      report_hash: String(row.report_hash),
      ...typeof row.stated_status === "string" ? { stated_status: row.stated_status } : {},
      ...typeof row.reason === "string" ? { reason: row.reason } : {}
    };
  }
  const judged = judgeStageReport({
    stage: current,
    agentId,
    reading: report.reading,
    rows,
    violations,
    checksRed: isChecksRed(context.projectRoot, context.dirName, current)
  });
  const turnLimit = report.source === "none" ? turnLimitReason(current, turns) : null;
  const reason = judged.reason ?? turnLimit;
  return {
    ...shared,
    report_status: judged.report_status,
    report_stated: judged.report_stated,
    advance: judged.advance,
    decision: judged.decision,
    ...report.message === null ? {} : { report_hash: sha256Hex(report.message) },
    ...judged.stated_status ? { stated_status: judged.stated_status } : {},
    ...reason ? { reason } : {}
  };
}
function recordStageAgentStart(input) {
  try {
    const agentType = typeof input.payload.agent_type === "string" ? input.payload.agent_type : null;
    const stage = stageFromAgentType(agentType);
    if (!stage || agentType === null) {
      return false;
    }
    const sessionId = resolveHookSession(input.projectRoot, input.payload);
    const dirName = currentFeature(input.projectRoot, sessionId);
    if (!dirName) {
      return false;
    }
    appendFeatureStageRow(
      input.projectRoot,
      sessionId,
      dirName,
      {
        kind: STAGE_AGENT_KIND,
        stage,
        agent: agentType,
        ...agentIdField(input.payload),
        event_status: "started",
        host_pid: process.ppid,
        tokens_used: 0,
        tokens_not_recarried: 0,
        estimate: true
      },
      input.now
    );
    return true;
  } catch {
    return false;
  }
}
function recordStageAgentCompletion(input) {
  try {
    const stage = stageFromAgentType(
      typeof input.payload.agent_type === "string" ? input.payload.agent_type : null
    );
    if (!stage) {
      return false;
    }
    const sessionId = resolveHookSession(input.projectRoot, input.payload);
    const dirName = currentFeature(input.projectRoot, sessionId);
    if (!dirName) {
      return false;
    }
    const tokens = resolveStageAgentTokens(input.payload, input.transcriptText);
    const stages = stagesRunByAgent(input.projectRoot, dirName, stage, input.payload);
    const judgement = judgeStageAgentReturn(stage, input.payload, {
      projectRoot: input.projectRoot,
      dirName,
      adapter: input.adapter,
      fallbackTranscript: input.transcriptText
    });
    if (judgement.report_source === "none") {
      input.log?.(
        `stage-agent-completion: no report found agent=${agentIdField(input.payload).agent_id ?? "none"} stage=${stage}`
      );
    }
    appendFeatureStageRow(
      input.projectRoot,
      sessionId,
      dirName,
      {
        kind: STAGE_AGENT_KIND,
        stage,
        ...stages.length > 1 ? { stages } : {},
        agent: input.payload.agent_type,
        ...agentIdField(input.payload),
        event_status: "completed",
        tokens_used: tokens.tokens_used,
        tokens_not_recarried: tokens.tokens_not_recarried,
        estimate: !tokens.exact,
        ...requestedSetting(input.projectRoot, sessionId, stage),
        ...judgement
      },
      input.now
    );
    return true;
  } catch {
    return false;
  }
}
async function endStoppedAgentRuns(input) {
  const agentId = agentIdField(input.payload).agent_id;
  if (!agentId) return 0;
  const ended = await endAgentRuns(input.projectRoot, agentId, input.probe);
  if (ended.length === 0) return 0;
  const sessionId = resolveSessionId(input.projectRoot, null);
  const dirName = currentFeature(input.projectRoot, sessionId);
  if (dirName !== null) {
    for (const run of ended) {
      appendFeatureStageRow(input.projectRoot, sessionId, dirName, {
        kind: PROCESS_GROUP_ENDED_KIND,
        agent: "paqad-ai",
        agent_id: agentId,
        pid: run.pid,
        pgid: run.pgid,
        reason: run.label
      });
    }
  }
  return ended.length;
}

export {
  stageFromAgentType,
  resolveTokenCounts,
  resolveStageAgentTokens,
  stagesRunByAgent,
  judgeStageAgentReturn,
  recordStageAgentStart,
  recordStageAgentCompletion,
  endStoppedAgentRuns
};
