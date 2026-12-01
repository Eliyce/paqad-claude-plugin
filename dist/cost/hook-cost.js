import { createRequire as __paqadCreateRequire } from 'module'; const require = __paqadCreateRequire(import.meta.url);
import {
  changeCostWindow,
  computeChangeCost,
  updateCostCache,
  updateSessionCostCache,
  writeChangeCost
} from "../chunk-RNJYQXUB.js";
import "../chunk-Q4QQXZKI.js";
import {
  readRouteTurns
} from "../chunk-KQPZG2PL.js";
import "../chunk-Q2UJ4277.js";
import "../chunk-HEJGITDA.js";
import {
  readWorkflowState
} from "../chunk-2TD6SROM.js";
import "../chunk-TL46Z4SF.js";
import "../chunk-6DBZVCAX.js";
import {
  currentFeature
} from "../chunk-OP22TLPJ.js";
import "../chunk-I6DM6M2H.js";
import "../chunk-QA3JJM6G.js";
import "../chunk-XYUE3COW.js";
import "../chunk-DPRQWAIN.js";
import "../chunk-T3CMC5BW.js";
import "../chunk-W4FLPBQ7.js";
import "../chunk-KBI3NBN2.js";
import "../chunk-SBTHC7O3.js";
import "../chunk-N6OZBLE3.js";
import "../chunk-YPOHZLD5.js";
import "../chunk-XMAWMMAX.js";
import "../chunk-Q5YP4CXZ.js";
import "../chunk-3IRFLQKS.js";
import "../chunk-TZCIQC7B.js";
import "../chunk-DZSC6KCZ.js";
import "../chunk-NCABIBTI.js";
import "../chunk-SIRXYFLU.js";
import "../chunk-YQXCMPNU.js";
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
