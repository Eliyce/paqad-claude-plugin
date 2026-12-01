import { createRequire as __paqadCreateRequire } from 'module'; const require = __paqadCreateRequire(import.meta.url);
import {
  formatAge,
  readHld,
  readWaitingIndex,
  resumeLine,
  sessionWaitingLine
} from "../chunk-I6ZUZCDO.js";
import {
  currentFeature,
  resumeFeatureByRef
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
import {
  detectTicketLinks,
  detectTicketRefs
} from "../chunk-XMAWMMAX.js";
import "../chunk-Q5YP4CXZ.js";
import {
  loadGitWorkflow
} from "../chunk-3IRFLQKS.js";
import "../chunk-TZCIQC7B.js";
import "../chunk-DZSC6KCZ.js";
import "../chunk-NCABIBTI.js";
import "../chunk-SIRXYFLU.js";
import "../chunk-YQXCMPNU.js";
import "../chunk-J4QODNJ7.js";
import "../chunk-DXLUDYVF.js";
import "../chunk-CXOSO3MD.js";
import "../chunk-N5NGAL5F.js";
import "../chunk-SDHAID2P.js";
import "../chunk-OIZMTBKP.js";
import {
  init_esm_shims
} from "../chunk-G5ZPBAMA.js";

// src/hld/session.ts
init_esm_shims();
function stillWaiting(projectRoot, entry) {
  return readHld(projectRoot, entry.dir)?.state === "awaiting_sign_off";
}
function waitingSignOffLines(projectRoot, now = /* @__PURE__ */ new Date()) {
  return readWaitingIndex(projectRoot).filter((entry) => stillWaiting(projectRoot, entry)).map((entry) => sessionWaitingLine(entry.ref, formatAge(entry.posted_at, now)));
}
function waitingSignOffText(projectRoot, now = /* @__PURE__ */ new Date()) {
  const lines = waitingSignOffLines(projectRoot, now);
  return lines.length === 0 ? null : lines.join("\n");
}
function sourceRefs(projectRoot, prompt) {
  const refs = [];
  for (const source of Object.values(loadGitWorkflow(projectRoot).config.tickets.sources)) {
    try {
      for (const match of prompt.matchAll(new RegExp(source.pattern, "g"))) refs.push(match[0]);
    } catch {
      continue;
    }
  }
  return refs;
}
function names(entry, candidates) {
  const ref = entry.ref.toLowerCase();
  return candidates.some((candidate) => {
    const value = candidate.toLowerCase();
    return value === ref || value.startsWith("#") && ref.endsWith(value);
  });
}
function resumeWaitingByPrompt(projectRoot, sessionId, prompt, now) {
  const waiting = readWaitingIndex(projectRoot);
  if (waiting.length === 0) return null;
  const candidates = [
    ...detectTicketRefs(prompt, "generic"),
    ...detectTicketLinks(prompt).map((link) => link.ref),
    ...sourceRefs(projectRoot, prompt)
  ];
  if (candidates.length === 0) return null;
  const active = currentFeature(projectRoot, sessionId, now);
  const entry = waiting.find(
    (item) => item.dir !== active && names(item, candidates) && stillWaiting(projectRoot, item)
  );
  if (!entry) return null;
  const resumed = resumeFeatureByRef(projectRoot, sessionId, entry.dir, now);
  return resumed === null ? null : resumeLine(entry.ref);
}
export {
  resumeWaitingByPrompt,
  waitingSignOffLines,
  waitingSignOffText
};
