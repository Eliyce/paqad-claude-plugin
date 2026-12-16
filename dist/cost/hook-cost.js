import { createRequire as __paqadCreateRequire } from 'module'; const require = __paqadCreateRequire(import.meta.url);
import {
  changeCostWindow,
  computeChangeCost,
  updateCostCache,
  updateSessionCostCache,
  writeChangeCost
} from "../chunk-7TY7HRY2.js";
import "../chunk-6FZG5FIS.js";
import {
  readRouteTurns
} from "../chunk-KDBAZYCQ.js";
import "../chunk-OJEFCP53.js";
import "../chunk-6ZPCZ2MN.js";
import {
  readWorkflowState
} from "../chunk-TAMEF6BU.js";
import "../chunk-5SB4YTFK.js";
import "../chunk-DG47UECF.js";
import {
  currentFeature
} from "../chunk-TC6DHTMT.js";
import "../chunk-VAP3AZPY.js";
import "../chunk-X4FRGXZ2.js";
import "../chunk-EWSUQW5Z.js";
import "../chunk-JRBUHAMV.js";
import "../chunk-DJHCSAW2.js";
import "../chunk-U3BSQOHM.js";
import "../chunk-EYAL66CU.js";
import "../chunk-WMWFHFRW.js";
import "../chunk-6AOFIYRV.js";
import "../chunk-IIA7LV3W.js";
import "../chunk-AQVUQC5D.js";
import "../chunk-A4RG3MZP.js";
import "../chunk-IUO3DG75.js";
import "../chunk-PNIKFPIG.js";
import "../chunk-W4STXZAS.js";
import "../chunk-MQ3NCZLR.js";
import "../chunk-JCKVCJWN.js";
import "../chunk-DCXI54PW.js";
import "../chunk-QUAFYZKS.js";
import {
  hookSessionCandidates,
  resolveHookSession
} from "../chunk-DBYPXUR6.js";
import "../chunk-RI6GLZML.js";
import "../chunk-67Y3GIWC.js";
import "../chunk-CHKUF7O2.js";
import "../chunk-7Q6EAGLN.js";
import {
  init_esm_shims
} from "../chunk-ALT4ZLQ4.js";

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
