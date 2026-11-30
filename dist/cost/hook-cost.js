import { createRequire as __paqadCreateRequire } from 'module'; const require = __paqadCreateRequire(import.meta.url);
import {
  changeCostWindow,
  computeChangeCost,
  updateCostCache,
  updateSessionCostCache,
  writeChangeCost
} from "../chunk-G5SXL4G3.js";
import "../chunk-HDELZLIY.js";
import {
  readRouteTurns
} from "../chunk-VY2IMX7F.js";
import "../chunk-Q2UJ4277.js";
import "../chunk-HEJGITDA.js";
import {
  readWorkflowState
} from "../chunk-VKWKLFET.js";
import "../chunk-TL46Z4SF.js";
import "../chunk-6DBZVCAX.js";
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
  hookSessionCandidates,
  resolveHookSession
} from "../chunk-DXLUDYVF.js";
import "../chunk-CXOSO3MD.js";
import "../chunk-N5NGAL5F.js";
import "../chunk-SDHAID2P.js";
import "../chunk-OIZMTBKP.js";
import {
  init_esm_shims
} from "../chunk-G5ZPBAMA.js";

// src/cost/hook-cost.ts
init_esm_shims();
function refreshChangeCostFromHook(input) {
  const sessionId = resolveHookSession(input.projectRoot, input.payload);
  const dirName = currentFeature(input.projectRoot, sessionId);
  if (!dirName) {
    keepSessionTranscript(
      input,
      hookSessionCandidates(input.projectRoot, input.payload)[0] ?? sessionId
    );
    return "no-feature";
  }
  const window = changeCostWindow(input.projectRoot, dirName, input.now);
  if (window === null) return "no-window";
  updateCostCache({
    projectRoot: input.projectRoot,
    sessionId,
    dirName,
    payload: input.payload,
    floor: window.from
  });
  const record = computeChangeCost(input.projectRoot, dirName, { now: input.now });
  if (record === null) return "no-window";
  if (record.sources === 0) return "no-sources";
  writeChangeCost(input.projectRoot, dirName, record, sessionId);
  return "written";
}
function sessionFloor(projectRoot, sessionId, now) {
  return readRouteTurns(projectRoot, sessionId)[0]?.at ?? readWorkflowState(projectRoot, sessionId).turn_started_at ?? now().toISOString();
}
function keepSessionTranscript(input, sessionId) {
  updateSessionCostCache({
    projectRoot: input.projectRoot,
    sessionId,
    payload: input.payload,
    floor: sessionFloor(input.projectRoot, sessionId, input.now ?? (() => /* @__PURE__ */ new Date()))
  });
}
export {
  refreshChangeCostFromHook
};
