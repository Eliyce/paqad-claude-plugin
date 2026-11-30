import { createRequire as __paqadCreateRequire } from 'module'; const require = __paqadCreateRequire(import.meta.url);
import {
  CAPABILITY_IMPLS,
  clearRuleStopRecord,
  frontendTriggerOrFault,
  isManagedEnv,
  takeAllowedOnce,
  visualEvidenceFlagOn,
  writeRuleStopRecord
} from "../chunk-GFXQ5J22.js";
import "../chunk-G5SXL4G3.js";
import "../chunk-ODKWI6SA.js";
import "../chunk-2HACB5CT.js";
import "../chunk-ATJWQGKX.js";
import "../chunk-A7CMZ6NE.js";
import "../chunk-2B4KZN22.js";
import "../chunk-BXZY3FLW.js";
import "../chunk-DMD5LQA4.js";
import "../chunk-FQVAS2WV.js";
import "../chunk-HDELZLIY.js";
import "../chunk-C3FH5AYD.js";
import "../chunk-V4IBEXMG.js";
import "../chunk-G53ONLCQ.js";
import "../chunk-EBO4LTX4.js";
import "../chunk-BDNBTMZL.js";
import "../chunk-PHL5UOKX.js";
import "../chunk-VY2IMX7F.js";
import "../chunk-P3IYZIGS.js";
import "../chunk-AU3OTF6H.js";
import {
  appendHooksLog
} from "../chunk-Q2UJ4277.js";
import "../chunk-AREOSO4G.js";
import "../chunk-FIC2T6U6.js";
import "../chunk-HZXK65J2.js";
import "../chunk-VAHAQVOV.js";
import "../chunk-Y4BY35LG.js";
import {
  capabilitiesForSeam
} from "../chunk-QDA56HIM.js";
import "../chunk-RI5WZHLT.js";
import "../chunk-7GJRFLQ5.js";
import "../chunk-4HB5RK5W.js";
import "../chunk-HEJGITDA.js";
import "../chunk-4O2YD4ZN.js";
import "../chunk-RXWIVUJV.js";
import "../chunk-EPWKWKGJ.js";
import "../chunk-DK3ZAZNE.js";
import "../chunk-VKWKLFET.js";
import "../chunk-H6HBLOWQ.js";
import "../chunk-TL46Z4SF.js";
import "../chunk-5EVRSGDG.js";
import "../chunk-NF56FCLJ.js";
import "../chunk-5ZGGAE7T.js";
import "../chunk-74OT3B42.js";
import {
  hudLastBlockPath
} from "../chunk-6DBZVCAX.js";
import "../chunk-DE72RWA7.js";
import "../chunk-5KDVEW3I.js";
import {
  currentFeature
} from "../chunk-7NKZUGB2.js";
import "../chunk-NGVOMMYL.js";
import "../chunk-QA3JJM6G.js";
import "../chunk-XYUE3COW.js";
import "../chunk-DPRQWAIN.js";
import "../chunk-IYZNK7Q2.js";
import "../chunk-CBGJVWVT.js";
import "../chunk-3VPLM4VR.js";
import "../chunk-CDKUTS6I.js";
import "../chunk-SRAW7L4N.js";
import "../chunk-YPOHZLD5.js";
import "../chunk-YI7GGGDM.js";
import "../chunk-E53FCJIC.js";
import "../chunk-TZCIQC7B.js";
import "../chunk-DZSC6KCZ.js";
import "../chunk-NCABIBTI.js";
import "../chunk-J4QODNJ7.js";
import {
  resolveSessionId
} from "../chunk-DXLUDYVF.js";
import "../chunk-CXOSO3MD.js";
import {
  featureFilePath
} from "../chunk-N5NGAL5F.js";
import "../chunk-SDHAID2P.js";
import {
  PATHS
} from "../chunk-OIZMTBKP.js";
import {
  init_esm_shims
} from "../chunk-G5ZPBAMA.js";

// src/kernel/gate.ts
init_esm_shims();

// src/visual-evidence/reminder.ts
init_esm_shims();
import { existsSync, mkdirSync, writeFileSync } from "fs";
import { isAbsolute, join, relative } from "path";
var VISUAL_EVIDENCE_REMINDER = "This is a frontend change and visual evidence is on. Before review, run `paqad-ai visual-evidence run` or attach screenshots with `paqad-ai visual-evidence attach`.";
var REMINDER_MARKER_DIR = join(PATHS.AGENCY_SESSION_DIR, "visual-evidence-reminded");
function visualEvidenceReminder(input) {
  const { projectRoot } = input;
  if (!visualEvidenceFlagOn(projectRoot)) return null;
  const targets = input.targetPaths.map(
    (target) => isAbsolute(target) ? relative(projectRoot, target) : target
  );
  if (!frontendTriggerOrFault(projectRoot, targets).triggered) return null;
  const dirName = currentFeature(projectRoot, resolveSessionId(projectRoot, input.sessionId));
  if (!dirName) return null;
  if (existsSync(join(projectRoot, featureFilePath(dirName, "visualEvidence")))) return null;
  const marker = join(projectRoot, REMINDER_MARKER_DIR, dirName);
  try {
    mkdirSync(join(projectRoot, REMINDER_MARKER_DIR), { recursive: true });
    writeFileSync(marker, `${(/* @__PURE__ */ new Date()).toISOString()}
`, { encoding: "utf8", flag: "wx" });
  } catch {
    return null;
  }
  return VISUAL_EVIDENCE_REMINDER;
}

// src/kernel/gate.ts
var ALLOW_ONCE_REASON = "You allowed this edit once in the paqad HUD, and paqad recorded the override. Approve to run it.";
function reminderContext(projectRoot, env, payload) {
  try {
    return visualEvidenceReminder({
      projectRoot,
      targetPaths: payload?.targetPaths ?? (payload?.targetPath ? [payload.targetPath] : []),
      sessionId: payload?.sessionId ?? env.CLAUDE_SESSION_ID ?? null
    }) ?? "";
  } catch {
    return "";
  }
}
function errorKind(error) {
  if (error && typeof error === "object" && "code" in error && typeof error.code === "string") {
    return error.code;
  }
  return error instanceof Error ? error.name : "unknown";
}
function callerLoadedFramework(entryLoaded) {
  try {
    return entryLoaded?.() === true;
  } catch {
    return false;
  }
}
function syncRuleStopRecord(projectRoot, env, payload, blocking, entryLoaded) {
  const sessionId = payload?.sessionId ?? env.CLAUDE_SESSION_ID;
  if (!sessionId) return;
  const violation = blocking.flatMap((outcome) => outcome.violations ?? [])[0];
  const sole = blocking.length === 1 && (blocking[0]?.violations?.length ?? 0) > 0 && callerLoadedFramework(entryLoaded);
  try {
    if (!violation) {
      if (blocking.length === 0) clearRuleStopRecord(projectRoot, sessionId);
      return;
    }
    writeRuleStopRecord({
      projectRoot,
      sessionId,
      rule: violation.rule_id,
      title: violation.title ?? null,
      file: violation.file,
      toolUseId: payload?.toolUseId ?? null,
      managed: isManagedEnv(env),
      sole,
      toolInput: payload?.toolInput
    });
  } catch (error) {
    appendHooksLog(
      projectRoot,
      `capability-gate rule-stop record not written: ${errorKind(error)} ${hudLastBlockPath(projectRoot, sessionId)}`
    );
  }
}
function allowedOnce(projectRoot, env, payload, blocking) {
  try {
    const sessionId = payload?.sessionId ?? env.CLAUDE_SESSION_ID;
    if (!sessionId || isManagedEnv(env)) return false;
    if (payload?.adapter !== void 0 && payload.adapter !== "claude-code") return false;
    const violations = blocking.length === 1 ? blocking[0]?.violations ?? [] : [];
    const violation = violations.length === 1 ? violations[0] : void 0;
    if (!violation) return false;
    const taken = takeAllowedOnce(projectRoot, sessionId, {
      toolUseId: payload?.toolUseId,
      rule: violation.rule_id,
      file: violation.file
    });
    if (taken) {
      appendHooksLog(
        projectRoot,
        `capability-gate allowed once: asked for ${violation.rule_id} on ${violation.file} (tool_use_id ${payload?.toolUseId})`
      );
    }
    return taken;
  } catch (error) {
    appendHooksLog(projectRoot, `capability-gate allowed-once check failed: ${errorKind(error)}`);
    return false;
  }
}
async function runCapabilityGate(input) {
  const { projectRoot, seam, env = process.env, payload, entryLoaded, startedAt, now } = input;
  const outcomes = [];
  const narrations = [];
  const contexts = [];
  for (const descriptor of capabilitiesForSeam(seam)) {
    const capability = CAPABILITY_IMPLS.get(descriptor.id);
    if (!capability) {
      continue;
    }
    const outcome = await capability.evaluate({
      projectRoot,
      seam,
      env,
      payload,
      ...startedAt === void 0 ? {} : { startedAt },
      ...now ? { now } : {}
    });
    if (outcome.narration) {
      narrations.push(outcome.narration);
    }
    if (outcome.context) {
      contexts.push(outcome.context);
    }
    if (outcome.ran && outcome.summary) {
      outcomes.push(outcome);
    }
  }
  const narration = narrations.join("\n");
  const context = seam === "pre-mutation" ? [...contexts, reminderContext(projectRoot, env, payload)].filter(Boolean).join("\n") : "";
  const blocking = outcomes.filter((outcome) => outcome.blocking);
  if (seam === "pre-mutation" && allowedOnce(projectRoot, env, payload, blocking)) {
    return { block: false, ask: ALLOW_ONCE_REASON, summary: "", narration, context };
  }
  if (seam === "pre-mutation") {
    syncRuleStopRecord(projectRoot, env, payload, blocking, entryLoaded);
  }
  if (blocking.length > 0) {
    return {
      block: true,
      summary: blocking.map((outcome) => outcome.summary).join("\n"),
      narration,
      context
    };
  }
  return {
    block: false,
    summary: outcomes.map((outcome) => outcome.summary).join("\n"),
    narration,
    context
  };
}
export {
  ALLOW_ONCE_REASON,
  runCapabilityGate
};
