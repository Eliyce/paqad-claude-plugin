import { createRequire as __paqadCreateRequire } from 'module'; const require = __paqadCreateRequire(import.meta.url);
import {
  formatAge,
  readHld,
  readWaitingIndex,
  resumeLine,
  sessionWaitingLine
} from "../chunk-LEUBHO4E.js";
import {
  currentFeature,
  resumeFeatureByRef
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
import {
  detectTicketLinks,
  detectTicketRefs
} from "../chunk-AQVUQC5D.js";
import "../chunk-A4RG3MZP.js";
import {
  loadGitWorkflow
} from "../chunk-N33SWINQ.js";
import "../chunk-PNIKFPIG.js";
import "../chunk-W4STXZAS.js";
import "../chunk-MQ3NCZLR.js";
import "../chunk-JCKVCJWN.js";
import "../chunk-DCXI54PW.js";
import "../chunk-QUAFYZKS.js";
import "../chunk-DBYPXUR6.js";
import "../chunk-RI6GLZML.js";
import "../chunk-67Y3GIWC.js";
import "../chunk-CHKUF7O2.js";
import "../chunk-7Q6EAGLN.js";
import {
  init_esm_shims
} from "../chunk-ALT4ZLQ4.js";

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
