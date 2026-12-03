import { createRequire as __paqadCreateRequire } from 'module'; const require = __paqadCreateRequire(import.meta.url);
import {
  CAPABILITY_IMPLS,
  clearRuleStopRecord,
  frontendTriggerOrFault,
  isManagedEnv,
  takeAllowedOnce,
  visualEvidenceFlagOn,
  writeRuleStopRecord
} from "../chunk-7VRJA3OD.js";
import "../chunk-3FA4SIPY.js";
import "../chunk-PPBAB36L.js";
import "../chunk-DC3JBALR.js";
import "../chunk-WDEA43GE.js";
import "../chunk-MTQ7EYVG.js";
import "../chunk-IN6PKTL2.js";
import "../chunk-LEUBHO4E.js";
import "../chunk-ZG762MJB.js";
import "../chunk-SPJWHSGG.js";
import "../chunk-DSJKLIVS.js";
import "../chunk-ERHYWP35.js";
import "../chunk-6ZPBMH5N.js";
import "../chunk-4KLVWY26.js";
import "../chunk-IEHK2B6X.js";
import "../chunk-DTKAHMBE.js";
import "../chunk-IN3PFUC2.js";
import "../chunk-ULIZYJXB.js";
import "../chunk-4CBDTUPF.js";
import "../chunk-FGCHG6JK.js";
import {
  appendHooksLog
} from "../chunk-OJEFCP53.js";
import "../chunk-4COHVRS5.js";
import "../chunk-QJOPAZSX.js";
import "../chunk-OUF7NPND.js";
import "../chunk-ELCNLRJF.js";
import "../chunk-ZAFS47DS.js";
import {
  capabilitiesForSeam
} from "../chunk-TUPNVSPY.js";
import "../chunk-IRS2OOAX.js";
import "../chunk-CMK42U6O.js";
import "../chunk-XQXU3AYE.js";
import "../chunk-6ZPCZ2MN.js";
import "../chunk-ZYLOJX5U.js";
import "../chunk-6QBYLATC.js";
import "../chunk-BFYZ42EP.js";
import "../chunk-J3ES2APV.js";
import "../chunk-IOZTJFNQ.js";
import "../chunk-O4KNFUW7.js";
import "../chunk-5SB4YTFK.js";
import "../chunk-7QSLW3AK.js";
import "../chunk-U6YQ4XBT.js";
import "../chunk-FFG6Z43K.js";
import "../chunk-PYDVHE4G.js";
import {
  hudLastBlockPath
} from "../chunk-DG47UECF.js";
import "../chunk-YK6D5OG5.js";
import "../chunk-LBIFE7TH.js";
import {
  currentFeature
} from "../chunk-TZLSNJGY.js";
import "../chunk-AGW4OHSE.js";
import "../chunk-X4FRGXZ2.js";
import "../chunk-EWSUQW5Z.js";
import "../chunk-JRBUHAMV.js";
import "../chunk-DJHCSAW2.js";
import "../chunk-S3YJRHDW.js";
import "../chunk-RQG4XZAH.js";
import "../chunk-IM4SPZYJ.js";
import "../chunk-INY4H52L.js";
import "../chunk-IIA7LV3W.js";
import "../chunk-AQVUQC5D.js";
import "../chunk-A4RG3MZP.js";
import "../chunk-N33SWINQ.js";
import "../chunk-PNIKFPIG.js";
import "../chunk-W4STXZAS.js";
import "../chunk-MQ3NCZLR.js";
import "../chunk-JCKVCJWN.js";
import "../chunk-DCXI54PW.js";
import "../chunk-QUAFYZKS.js";
import {
  resolveSessionId
} from "../chunk-DBYPXUR6.js";
import "../chunk-RI6GLZML.js";
import {
  featureFilePath
} from "../chunk-67Y3GIWC.js";
import "../chunk-CHKUF7O2.js";
import {
  PATHS
} from "../chunk-7Q6EAGLN.js";
import {
  init_esm_shims
} from "../chunk-ALT4ZLQ4.js";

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
