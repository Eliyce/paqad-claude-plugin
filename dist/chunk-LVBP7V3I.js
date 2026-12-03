import { createRequire as __paqadCreateRequire } from 'module'; const require = __paqadCreateRequire(import.meta.url);
import {
  detectTicketRefs
} from "./chunk-AQVUQC5D.js";
import {
  require_ajv
} from "./chunk-42573RTV.js";
import {
  computeSessionRowHash
} from "./chunk-QUAFYZKS.js";
import {
  COST_DOC_TYPE,
  COST_SCHEMA,
  COST_SCHEMA_VERSION,
  ESTIMATE_DOC_TYPE,
  ESTIMATE_SCHEMA_VERSION,
  FEATURE_DOC_SCHEMA_VERSION,
  FEATURE_DOC_TYPE,
  PLAN_DOC_TYPE,
  REVIEW_DOC_TYPE,
  ULID_BODY,
  deriveSlug,
  formatFeatureDirName,
  ulid
} from "./chunk-67Y3GIWC.js";
import {
  __toESM,
  init_esm_shims
} from "./chunk-ALT4ZLQ4.js";

// src/compliance/markdown.ts
init_esm_shims();
import { createHash } from "crypto";
function sha256Hex(input) {
  return createHash("sha256").update(input).digest("hex");
}
function splitLines(source) {
  return source.replace(/\r\n/g, "\n").split("\n");
}
function parseHeadings(lines) {
  const headings = [];
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    const match = /^(#{1,6})\s+(.*\S)\s*$/.exec(line);
    if (!match) continue;
    headings.push({
      level: match[1].length,
      text: match[2],
      line: index + 1
    });
  }
  return headings;
}
function buildHeadingPath(headings, line) {
  const stack = [];
  for (const heading of headings) {
    if (heading.line > line) break;
    while (stack.length > 0 && stack[stack.length - 1].level >= heading.level) {
      stack.pop();
    }
    stack.push(heading);
  }
  return stack.map((heading) => heading.text).join(" > ");
}
function classifySection(sectionPath) {
  const normalized = sectionPath.toLowerCase();
  if (/(?:^|> )(?:\d+(?:\.\d+)*\.?\s*)?(?:acceptance criteria\b|definition of done\b|ac\b)/.test(
    normalized
  )) {
    return { path: sectionPath, category: "acceptance" };
  }
  if (/(?:^|> )(?:\d+(?:\.\d+)*\.?\s*)?edge cases?\b|\bec-/.test(normalized)) {
    return { path: sectionPath, category: "edge-case" };
  }
  if (/(?:^|> )(?:\d+(?:\.\d+)*\.?\s*)?non-functional(?: requirements?)?\b|\bnfr\b/.test(normalized)) {
    return { path: sectionPath, category: "non-functional" };
  }
  if (/(?:^|> )(?:\d+(?:\.\d+)*\.?\s*)?functional requirements\b|\bfr-/.test(normalized)) {
    return { path: sectionPath, category: "functional" };
  }
  return { path: sectionPath, category: "unclassified" };
}
function makeDeterministicGeneratedId(sectionPath, index) {
  const digest = sha256Hex(`${sectionPath}::${index}`);
  return `GEN-${digest.slice(0, 12).toUpperCase()}`;
}
function normalizeCell(value) {
  return value.trim().replace(/\s+/g, " ");
}

// src/feature-evidence/mint.ts
init_esm_shims();
import { createHash as createHash2 } from "crypto";

// src/feature-evidence/envelope.ts
init_esm_shims();
var ENVELOPE_HEADER_KEYS = [
  "schema_version",
  "doc_type",
  "change",
  "session_id",
  "recorded_at",
  "content_hash"
];
var HEADER_KEY_SET = new Set(ENVELOPE_HEADER_KEYS);
function assertNoHeaderKeys(body, what) {
  const clash = Object.keys(body).filter((key) => HEADER_KEY_SET.has(key));
  if (clash.length > 0) {
    throw new Error(`${what} body carries envelope header keys: ${clash.join(", ")}`);
  }
}
function stampTime(now) {
  return (now ?? (() => /* @__PURE__ */ new Date()))().toISOString();
}
function buildEnvelopeHeader(identity) {
  return {
    schema_version: identity.schemaVersion,
    doc_type: identity.docType,
    change: identity.change,
    session_id: identity.sessionId,
    recorded_at: stampTime(identity.now),
    content_hash: identity.contentHash
  };
}
function buildDocumentEnvelope(input) {
  assertNoHeaderKeys(input.body, input.docType);
  const identity = {
    schema_version: input.schemaVersion,
    doc_type: input.docType,
    change: input.change,
    session_id: input.sessionId,
    ...input.body
  };
  const header = buildEnvelopeHeader({ ...input, contentHash: computeContentHash(identity) });
  return { ...header, ...input.body };
}
function stampBundleRow(input) {
  assertNoHeaderKeys(input.row, input.docType);
  const identity = {
    schema_version: input.schemaVersion,
    doc_type: input.docType,
    change: input.change,
    session_id: input.sessionId,
    ...input.row
  };
  const header = buildEnvelopeHeader({ ...input, contentHash: computeSessionRowHash(identity) });
  const stamped = { ...header, ...input.row };
  const errors = input.validate?.(stamped) ?? [];
  if (errors.length > 0) {
    throw new Error(`Invalid ${input.docType} row: ${errors.join("; ")}`);
  }
  return stamped;
}
function stringField(value) {
  return typeof value === "string" && value.length > 0 ? value : null;
}
function rowRecordedAt(row) {
  return stringField(row.recorded_at) ?? stringField(row.ts);
}
function carriesEnvelopeHeader(value) {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const doc = value;
  return typeof doc.doc_type === "string" && typeof doc.change === "string" && typeof doc.recorded_at === "string" && typeof doc.content_hash === "string";
}
function documentHashMatches(doc) {
  if (!carriesEnvelopeHeader(doc)) return null;
  return computeContentHash(doc) === doc.content_hash;
}
function rowHashMatches(row) {
  if (!carriesEnvelopeHeader(row)) return null;
  return computeSessionRowHash(row) === row.content_hash;
}
function buildTextHeader(input) {
  return buildEnvelopeHeader({ ...input, contentHash: sha256Hex(input.body) });
}
var FRONT_MATTER_FENCE = "---";
function renderFrontMatter(header, body) {
  const lines = ENVELOPE_HEADER_KEYS.map((key) => `${key}: ${JSON.stringify(header[key])}`);
  return `${FRONT_MATTER_FENCE}
${lines.join("\n")}
${FRONT_MATTER_FENCE}
${body}`;
}
function parseFrontMatterValue(raw) {
  try {
    const parsed = JSON.parse(raw);
    if (typeof parsed === "string" || typeof parsed === "number") {
      return parsed;
    }
  } catch {
  }
  return raw;
}
var FRONT_MATTER_PATTERN = /^---\r?\n([\s\S]*?)\r?\n---\r?\n/;
function splitFrontMatter(text) {
  const match = FRONT_MATTER_PATTERN.exec(text);
  if (!match) {
    return { header: null, body: text };
  }
  const header = {};
  for (const line of match[1].split(/\r?\n/)) {
    const colon = line.indexOf(":");
    if (colon <= 0) continue;
    header[line.slice(0, colon).trim()] = parseFrontMatterValue(line.slice(colon + 1).trim());
  }
  return { header, body: text.slice(match[0].length) };
}
function textHashMatches(text) {
  const { header, body } = splitFrontMatter(text);
  if (header?.change === void 0 || typeof header.content_hash !== "string") return null;
  return sha256Hex(body) === header.content_hash;
}
var REPORT_HEADER_SCRIPT_ID = "paqad-header";
function renderHeaderScript(header) {
  const ordered = Object.fromEntries(ENVELOPE_HEADER_KEYS.map((key) => [key, header[key]]));
  const json = JSON.stringify(ordered).replace(/</g, "\\u003c");
  return `<script type="application/json" id="${REPORT_HEADER_SCRIPT_ID}">${json}</script>`;
}
var HEADER_SCRIPT_PATTERN = new RegExp(
  `<script type="application/json" id="${REPORT_HEADER_SCRIPT_ID}">([\\s\\S]*?)</script>`
);
var AI_BOM_HEADER_PREFIX = "paqad:";
function toAiBomProperties(header) {
  return ENVELOPE_HEADER_KEYS.map((key) => ({
    name: `${AI_BOM_HEADER_PREFIX}${key}`,
    value: String(header[key])
  }));
}
function withReceiptHeader(header, block) {
  assertNoHeaderKeys(block, header.doc_type);
  return { ...header, ...block };
}

// src/feature-evidence/mint.ts
var UNTITLED_FEATURE_TITLE = "change";
var HASH_EXCLUDED_KEYS = /* @__PURE__ */ new Set(["content_hash", "created_at", "updated_at", "recorded_at"]);
function computeContentHash(record) {
  const identity = {};
  for (const key of Object.keys(record).sort()) {
    if (!HASH_EXCLUDED_KEYS.has(key)) {
      identity[key] = record[key];
    }
  }
  return createHash2("sha256").update(JSON.stringify(identity)).digest("hex");
}
function mintFeatureDirName(input) {
  const issue = resolveIssue(input);
  const slug = deriveSlug(titleWithoutRef(input.title, issue));
  const ulid2 = input.ulid ?? ulid(input.ulidSeed);
  const dirName = formatFeatureDirName({ issue, slug, ulid: ulid2 });
  return { dirName, issue, slug, ulid: ulid2 };
}
function resolveIssue(input) {
  if (input.issue !== void 0) {
    return normalizeIssue(input.issue);
  }
  const refs = detectTicketRefs(input.title, input.trackerKind ?? "generic");
  return normalizeIssue(refs[0] ?? null);
}
function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
function titleWithoutRef(title, issue) {
  if (issue === null) {
    return title;
  }
  const ref = escapeRegExp(issue);
  const tail = "(?![A-Za-z0-9])[:\\-\\s]*";
  const pattern = /^\d+$/.test(issue) ? new RegExp(`(?:(?<![\\w/])#${ref}|^\\s*${ref})${tail}`, "gi") : new RegExp(`(?<![A-Za-z0-9])#?${ref}${tail}`, "gi");
  const stripped = title.replace(pattern, " ").trim();
  return /[a-z0-9]/i.test(stripped) ? stripped : title;
}
function normalizeIssue(issue) {
  if (issue === null) {
    return null;
  }
  const stripped = issue.replace(/^#/, "").trim();
  return stripped.length > 0 ? stripped : null;
}
function buildFeatureRecord(input) {
  const now = input.now ?? (() => /* @__PURE__ */ new Date());
  const updatedAt = now().toISOString();
  const openedAt = input.recorded_at;
  return buildDocumentEnvelope({
    docType: FEATURE_DOC_TYPE,
    change: input.change,
    sessionId: input.session_id,
    schemaVersion: FEATURE_DOC_SCHEMA_VERSION,
    now: openedAt === void 0 ? () => new Date(updatedAt) : () => new Date(openedAt),
    body: {
      issue: input.issue,
      title: input.title,
      slug: input.slug,
      lane: input.lane ?? null,
      status: input.status ?? "active",
      spec_id: input.spec_id ?? null,
      adapter: input.adapter,
      branch: input.branch ?? null,
      base_branch: input.base_branch ?? null,
      updated_at: updatedAt,
      ...input.kind !== void 0 ? { kind: input.kind } : {},
      ...input.lane_source !== void 0 ? { lane_source: input.lane_source } : {},
      ...input.lane_resized !== void 0 ? { lane_resized: input.lane_resized } : {},
      ...input.lane_raised !== void 0 ? { lane_raised: input.lane_raised } : {},
      ...input.lane_raised_for_authoring !== void 0 ? { lane_raised_for_authoring: input.lane_raised_for_authoring } : {}
    }
  });
}
function buildReviewRecord(input) {
  return buildDocumentEnvelope({
    docType: REVIEW_DOC_TYPE,
    change: input.change,
    sessionId: input.session_id,
    schemaVersion: FEATURE_DOC_SCHEMA_VERSION,
    now: input.now,
    body: {
      summary: input.summary,
      verdict: input.verdict,
      findings: input.findings ?? [],
      checked: input.checked ?? [],
      rollback: input.rollback
    }
  });
}
function buildPlanRecord(input) {
  return buildDocumentEnvelope({
    docType: PLAN_DOC_TYPE,
    change: input.change,
    sessionId: input.session_id,
    schemaVersion: FEATURE_DOC_SCHEMA_VERSION,
    now: input.now,
    body: {
      summary: input.summary,
      steps: input.steps ?? [],
      modules_touched: input.modules_touched ?? [],
      decisions: input.decisions ?? [],
      risks: input.risks ?? [],
      ...input.reuse === void 0 ? {} : { reuse: input.reuse },
      ...input.slicing === void 0 ? {} : input.slicing
    }
  });
}

// src/feature-evidence/schema.ts
init_esm_shims();
var import_ajv = __toESM(require_ajv(), 1);

// src/visual-evidence/types.ts
init_esm_shims();
var VISUAL_EVIDENCE_DOC_TYPE = "paqad.visual-evidence";
var VISUAL_EVIDENCE_SCHEMA_VERSION = 2;
var VE_SKIP_REASONS = [
  "not-frontend",
  "flag-off",
  "no-documented-flow",
  "no-capture-script",
  "capture-script-invalid",
  "playwright-not-provisioned",
  "app-preview-not-configured",
  "app-not-reachable",
  "env-var-missing",
  "selector-not-found"
];
var VE_STEP_STATUSES = ["captured", "failed", "skipped"];
var VE_RESULTS = ["captured", "partial", "skipped"];
var VE_SOURCES = ["agent-attached", "mixed"];
var AGENT_ATTACHED_JOURNEY = "agent-attached";

// src/feature-evidence/schema.ts
var nullableString = { type: ["string", "null"] };
var ENVELOPE_HEADER_PROPERTIES = {
  schema_version: { type: "integer", minimum: 1 },
  doc_type: { type: "string", pattern: "^paqad\\.[a-z0-9-]+$" },
  change: { type: "string", pattern: `^${ULID_BODY}$` },
  session_id: { type: "string", minLength: 1 },
  recorded_at: { type: "string", minLength: 1 },
  content_hash: { type: "string", pattern: "^[0-9a-f]{64}$" }
};
var ENVELOPE_SCHEMA_FRAGMENT = {
  type: "object",
  required: [...ENVELOPE_HEADER_KEYS],
  properties: ENVELOPE_HEADER_PROPERTIES
};
function envelopedDocumentSchema(docType, schemaVersion, required, properties) {
  return {
    allOf: [
      ENVELOPE_SCHEMA_FRAGMENT,
      {
        type: "object",
        additionalProperties: false,
        required: [...required],
        properties: {
          ...ENVELOPE_HEADER_PROPERTIES,
          schema_version: { type: "integer", const: schemaVersion },
          doc_type: { const: docType },
          ...properties
        }
      }
    ]
  };
}
function versionedSchema(id, legacy, current) {
  return {
    $id: id,
    if: {
      type: "object",
      required: ["schema_version"],
      properties: { schema_version: { const: 1 } }
    },
    then: legacy,
    else: current
  };
}
var lane = { type: ["string", "null"], enum: ["fast", "graduated", "full", null] };
var laneMove = {
  type: "object",
  additionalProperties: false,
  required: ["from", "to", "reason", "files", "at"],
  properties: {
    from: { enum: ["fast", "graduated", "full"] },
    to: { enum: ["fast", "graduated", "full"] },
    reason: { type: "string", minLength: 1 },
    files: { type: "integer", minimum: 0 },
    at: { type: "string", minLength: 1 }
  }
};
var authoringLaneRaise = {
  type: "object",
  additionalProperties: false,
  required: ["from", "to", "reason", "path", "at"],
  properties: {
    from: { enum: ["fast", "graduated", "full"] },
    to: { enum: ["fast", "graduated", "full"] },
    reason: { type: "string", minLength: 1 },
    path: { type: "string", minLength: 1 },
    paths: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["kind", "path"],
        properties: {
          kind: { enum: ["skill", "agent"] },
          path: { type: "string", minLength: 1 }
        }
      }
    },
    at: { type: "string", minLength: 1 }
  }
};
var FEATURE_SCHEMA_V1 = {
  type: "object",
  additionalProperties: false,
  required: [
    "schema_version",
    "doc_type",
    "issue",
    "title",
    "slug",
    "ulid",
    "created_at",
    "updated_at",
    "lane",
    "status",
    "spec_id",
    "session_first_seen",
    "adapter",
    "content_hash"
  ],
  properties: {
    schema_version: { type: "integer", const: 1 },
    doc_type: { const: FEATURE_DOC_TYPE },
    issue: nullableString,
    title: { type: "string", minLength: 1 },
    slug: { type: "string", minLength: 1 },
    ulid: { type: "string", minLength: 1 },
    created_at: { type: "string", minLength: 1 },
    updated_at: { type: "string", minLength: 1 },
    lane,
    status: { enum: ["active", "paused", "done", "spec-only", "abandoned"] },
    spec_id: nullableString,
    session_first_seen: { type: "string", minLength: 1 },
    adapter: { type: "string", minLength: 1 },
    branch: nullableString,
    base_branch: nullableString,
    content_hash: { type: "string", minLength: 1 }
  }
};
var FEATURE_SCHEMA = versionedSchema(
  "paqad://schemas/feature.json",
  FEATURE_SCHEMA_V1,
  envelopedDocumentSchema(
    FEATURE_DOC_TYPE,
    FEATURE_DOC_SCHEMA_VERSION,
    [
      ...ENVELOPE_HEADER_KEYS,
      "issue",
      "title",
      "slug",
      "lane",
      "status",
      "spec_id",
      "adapter",
      "branch",
      "base_branch",
      "updated_at"
    ],
    {
      issue: nullableString,
      title: { type: "string", minLength: 1 },
      slug: { type: "string", minLength: 1 },
      lane,
      status: { enum: ["active", "paused", "done", "spec-only", "abandoned"] },
      spec_id: nullableString,
      adapter: { type: "string", minLength: 1 },
      branch: nullableString,
      base_branch: nullableString,
      updated_at: { type: "string", minLength: 1 },
      kind: { enum: ["fix", "other"] },
      lane_source: { enum: ["classifier", "manual", "plan"] },
      lane_resized: laneMove,
      lane_raised: laneMove,
      lane_raised_for_authoring: authoringLaneRaise
    }
  )
);
var tokenCount = { type: "integer", minimum: 0 };
var nullableUsd = { type: ["number", "null"], minimum: 0 };
var costTokens = {
  type: "object",
  additionalProperties: false,
  required: ["input", "output", "cache_read", "cache_write", "total"],
  properties: {
    input: tokenCount,
    output: tokenCount,
    cache_read: tokenCount,
    cache_write: tokenCount,
    total: tokenCount
  }
};
function costLine(key, value) {
  return {
    type: "object",
    additionalProperties: false,
    required: ["tokens", "usd", key],
    properties: { tokens: costTokens, usd: nullableUsd, [key]: value }
  };
}
var COST_BODY_KEYS = [
  "schema",
  "computed_at",
  "window",
  "price_table_date",
  "price_source",
  "basis",
  "label",
  "plan_note",
  "tokens",
  "usd",
  "unpriced_models",
  "by_model",
  "by_stage",
  "by_expert",
  "chief",
  "not_counted",
  "sources"
];
var COST_BODY_PROPERTIES = {
  schema: { const: COST_SCHEMA },
  computed_at: { type: "string", minLength: 1 },
  window: {
    type: "object",
    additionalProperties: false,
    required: ["from", "to", "sealed", "sealed_by"],
    properties: {
      from: { type: "string", minLength: 1 },
      to: { type: "string", minLength: 1 },
      sealed: { type: "boolean" },
      sealed_by: { enum: ["receipt", "close", null] }
    }
  },
  scope: { enum: ["change", "whole-session"] },
  price_table_date: { type: "string" },
  price_source: { type: "string" },
  basis: { type: "string" },
  label: { type: "string" },
  plan_note: { type: "string" },
  tokens: costTokens,
  usd: nullableUsd,
  unpriced_models: { type: "array", items: { type: "string" } },
  by_model: { type: "array", items: costLine("model", { type: "string", minLength: 1 }) },
  by_stage: { type: "array", items: costLine("stage", { type: "string", minLength: 1 }) },
  by_expert: {
    type: "array",
    items: {
      type: "object",
      additionalProperties: false,
      required: ["tokens", "usd", "role", "exact"],
      properties: {
        tokens: costTokens,
        usd: nullableUsd,
        role: { type: "string", minLength: 1 },
        exact: { type: "boolean" }
      }
    }
  },
  chief: {
    type: ["object", "null"],
    additionalProperties: false,
    required: ["tokens", "usd", "exact"],
    properties: { tokens: costTokens, usd: nullableUsd, exact: { type: "boolean" } }
  },
  not_counted: { type: "array", items: { type: "string" } },
  sources: tokenCount
};
var COST_RECORD_SCHEMA = {
  $id: "paqad://schemas/cost.json",
  ...envelopedDocumentSchema(
    COST_DOC_TYPE,
    COST_SCHEMA_VERSION,
    [...ENVELOPE_HEADER_KEYS, ...COST_BODY_KEYS],
    COST_BODY_PROPERTIES
  )
};
var estimateFigures = {
  type: "object",
  additionalProperties: false,
  required: ["wall_ms", "tokens", "usd"],
  properties: {
    wall_ms: { type: "integer", minimum: 0 },
    tokens: tokenCount,
    usd: { type: "number", minimum: 0 }
  }
};
var estimateRange = {
  type: "object",
  additionalProperties: false,
  required: ["low", "high"],
  properties: { low: estimateFigures, high: estimateFigures }
};
var ESTIMATE_BODY_KEYS = ["basis", "stages", "total", "currency", "price_table"];
var ESTIMATE_BODY_PROPERTIES = {
  basis: {
    type: "object",
    additionalProperties: false,
    required: ["kind", "reason", "count", "line"],
    properties: {
      kind: { enum: ["history", "defaults"] },
      reason: { enum: ["history", "no-history", "too-few", "too-slow"] },
      count: tokenCount,
      line: { type: "string", minLength: 1 }
    }
  },
  stages: {
    type: "array",
    items: {
      type: "object",
      additionalProperties: false,
      required: ["stage", "low", "high"],
      properties: {
        stage: { type: "string", minLength: 1 },
        low: estimateFigures,
        high: estimateFigures
      }
    }
  },
  total: estimateRange,
  currency: { const: "USD" },
  price_table: { type: "string", minLength: 1 }
};
var ESTIMATE_SCHEMA = {
  $id: "paqad://schemas/estimate.json",
  ...envelopedDocumentSchema(
    ESTIMATE_DOC_TYPE,
    ESTIMATE_SCHEMA_VERSION,
    [...ENVELOPE_HEADER_KEYS, ...ESTIMATE_BODY_KEYS],
    ESTIMATE_BODY_PROPERTIES
  )
};
var PLAN_BODY_PROPERTIES = {
  summary: { type: "string" },
  workstreams: {
    type: "array",
    items: { type: "object", required: ["id", "owned_files", "risk"] }
  },
  waves: { type: "array", items: { type: "array", items: { type: "string", minLength: 1 } } },
  joining: {
    type: "array",
    items: { type: "object", required: ["id", "area", "owned_files"] }
  },
  steps: {
    type: "array",
    items: {
      type: "object",
      additionalProperties: false,
      required: ["id", "description"],
      properties: {
        id: { type: "string", minLength: 1 },
        description: { type: "string", minLength: 1 },
        module: { type: "string", minLength: 1 },
        classification: {
          enum: ["ac-satisfying", "necessary-setup", "scaffolding", "over-build"]
        },
        files: { type: "array", items: { type: "string", minLength: 1 } }
      }
    }
  },
  modules_touched: { type: "array", items: { type: "string", minLength: 1 } },
  decisions: { type: "array", items: { type: "string", minLength: 1 } },
  risks: {
    type: "array",
    items: {
      type: "object",
      additionalProperties: false,
      required: ["description", "mitigation"],
      properties: {
        description: { type: "string", minLength: 1 },
        mitigation: { type: "string", minLength: 1 }
      }
    }
  },
  reuse: {
    type: "object",
    additionalProperties: false,
    required: ["consulted", "reusing", "new_constructs"],
    properties: {
      consulted: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          required: ["source", "query", "hits"],
          properties: {
            source: {
              enum: [
                "existing-surface",
                "index-query",
                "reuse-catalog",
                "module-doc",
                "grep",
                "framework-api",
                "framework-docs"
              ]
            },
            query: { type: "string", minLength: 1 },
            target: { type: "string", minLength: 1 },
            hits: { type: "integer", minimum: 0 }
          }
        }
      },
      reusing: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          required: ["symbol", "how"],
          properties: {
            symbol: { type: "string", minLength: 1 },
            file: { type: "string", minLength: 1 },
            how: { type: "string", minLength: 1 },
            package: { type: "string", minLength: 1 },
            version: { type: "string", minLength: 1 },
            provenance: { enum: ["asserted", "unknown-dynamic", "doc-derived"] }
          }
        }
      },
      new_constructs: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          required: ["name", "justification"],
          properties: {
            name: { type: "string", minLength: 1 },
            justification: { type: "string", minLength: 1 },
            framework_checked: {
              type: "object",
              additionalProperties: false,
              required: ["package", "nearest", "verdict"],
              properties: {
                package: { type: "string", minLength: 1 },
                nearest: { type: "string", minLength: 1 },
                verdict: { enum: ["reuse", "extend", "insufficient", "absent"] }
              }
            }
          }
        }
      }
    }
  }
};
var PLAN_SCHEMA_V1 = {
  type: "object",
  additionalProperties: false,
  required: [
    "schema_version",
    "doc_type",
    "issue",
    "title",
    "slug",
    "ulid",
    "summary",
    "steps",
    "modules_touched",
    "decisions",
    "risks",
    "created_at",
    "updated_at",
    "content_hash"
  ],
  properties: {
    schema_version: { type: "integer", const: 1 },
    doc_type: { const: PLAN_DOC_TYPE },
    issue: nullableString,
    title: { type: "string", minLength: 1 },
    slug: { type: "string", minLength: 1 },
    ulid: { type: "string", minLength: 1 },
    ...PLAN_BODY_PROPERTIES,
    created_at: { type: "string", minLength: 1 },
    updated_at: { type: "string", minLength: 1 },
    content_hash: { type: "string", minLength: 1 }
  }
};
var PLAN_SCHEMA = versionedSchema(
  "paqad://schemas/plan.json",
  PLAN_SCHEMA_V1,
  envelopedDocumentSchema(
    PLAN_DOC_TYPE,
    FEATURE_DOC_SCHEMA_VERSION,
    [...ENVELOPE_HEADER_KEYS, "summary", "steps", "modules_touched", "decisions", "risks"],
    PLAN_BODY_PROPERTIES
  )
);
var REVIEW_BODY_PROPERTIES = {
  summary: { type: "string", minLength: 1 },
  verdict: { enum: ["safe-to-merge", "needs-attention", "inconclusive"] },
  findings: {
    type: "array",
    items: {
      type: "object",
      additionalProperties: false,
      required: ["severity", "description"],
      properties: {
        severity: { enum: ["blocker", "major", "minor"] },
        description: { type: "string", minLength: 1 },
        file: { type: "string", minLength: 1 },
        deferred_to: { type: "string", pattern: `^TD-${ULID_BODY}$` }
      }
    }
  },
  checked: { type: "array", items: { type: "string", minLength: 1 } },
  rollback: { type: "string", minLength: 1 }
};
var REVIEW_SCHEMA_V1 = {
  type: "object",
  additionalProperties: false,
  required: [
    "schema_version",
    "doc_type",
    "issue",
    "title",
    "slug",
    "ulid",
    "summary",
    "verdict",
    "findings",
    "checked",
    "rollback",
    "created_at",
    "updated_at",
    "content_hash"
  ],
  properties: {
    schema_version: { type: "integer", const: 1 },
    doc_type: { const: REVIEW_DOC_TYPE },
    issue: nullableString,
    title: { type: "string", minLength: 1 },
    slug: { type: "string", minLength: 1 },
    ulid: { type: "string", minLength: 1 },
    ...REVIEW_BODY_PROPERTIES,
    created_at: { type: "string", minLength: 1 },
    updated_at: { type: "string", minLength: 1 },
    content_hash: { type: "string", minLength: 1 }
  }
};
var REVIEW_SCHEMA = versionedSchema(
  "paqad://schemas/review.json",
  REVIEW_SCHEMA_V1,
  envelopedDocumentSchema(
    REVIEW_DOC_TYPE,
    FEATURE_DOC_SCHEMA_VERSION,
    [...ENVELOPE_HEADER_KEYS, "summary", "verdict", "findings", "checked", "rollback"],
    REVIEW_BODY_PROPERTIES
  )
);
function visualEvidenceStepsSchema(timeKey) {
  return {
    type: "array",
    items: {
      type: "object",
      additionalProperties: false,
      required: ["index", "journey_id", "journey_step", "caption", "dir", timeKey, "status"],
      properties: {
        index: { type: "integer", minimum: 1 },
        journey_id: { type: "string", minLength: 1 },
        journey_step: { type: "integer", minimum: 1 },
        caption: { type: "string" },
        dir: { type: "string", minLength: 1 },
        route: { type: "string" },
        [timeKey]: { type: "string", minLength: 1 },
        image_sha256: { type: "string" },
        image_bytes: { type: "integer", minimum: 0 },
        status: { enum: [...VE_STEP_STATUSES] },
        failure: { type: "string" },
        ac: { type: "string", minLength: 1 }
      }
    }
  };
}
var VISUAL_EVIDENCE_BODY_PROPERTIES = {
  trigger: {
    type: "object",
    additionalProperties: false,
    required: ["changed_files", "matched_globs", "packs"],
    properties: {
      changed_files: { type: "array", items: { type: "string" } },
      matched_globs: { type: "array", items: { type: "string" } },
      packs: { type: "array", items: { type: "string" } }
    }
  },
  plan: {
    type: "array",
    items: {
      type: "object",
      additionalProperties: false,
      required: ["journey_id", "capture_script", "matched_by"],
      properties: {
        journey_id: { type: "string", minLength: 1 },
        capture_script: { type: "string", minLength: 1 },
        matched_by: {
          type: "array",
          items: {
            type: "object",
            additionalProperties: false,
            required: ["file", "surface", "module"],
            properties: {
              file: { type: "string" },
              surface: { type: "string" },
              module: { type: "string" }
            }
          }
        }
      }
    }
  },
  gif: {
    oneOf: [
      { type: "null" },
      {
        type: "object",
        additionalProperties: false,
        required: ["file", "frames", "frame_ms", "sha256", "bytes"],
        properties: {
          file: { type: "string", minLength: 1 },
          frames: { type: "integer", minimum: 0 },
          frame_ms: { type: "integer", minimum: 1 },
          sha256: { type: "string", minLength: 1 },
          bytes: { type: "integer", minimum: 0 }
        }
      }
    ]
  },
  skips: {
    type: "array",
    items: {
      type: "object",
      additionalProperties: false,
      required: ["reason", "detail"],
      properties: {
        reason: { enum: [...VE_SKIP_REASONS] },
        detail: { type: "string" }
      }
    }
  },
  result: { enum: [...VE_RESULTS] },
  source: { enum: [...VE_SOURCES] }
};
var VISUAL_EVIDENCE_SCHEMA_V1 = {
  type: "object",
  additionalProperties: false,
  required: [
    "schema_version",
    "doc_type",
    "generated_at",
    "content_hash",
    "trigger",
    "plan",
    "steps",
    "gif",
    "skips",
    "result"
  ],
  properties: {
    schema_version: { type: "integer", const: 1 },
    doc_type: { const: VISUAL_EVIDENCE_DOC_TYPE },
    generated_at: { type: "string", minLength: 1 },
    content_hash: { type: "string", minLength: 1 },
    ...VISUAL_EVIDENCE_BODY_PROPERTIES,
    steps: visualEvidenceStepsSchema("captured_at")
  }
};
var VISUAL_EVIDENCE_SCHEMA = versionedSchema(
  "paqad://schemas/visual-evidence.json",
  VISUAL_EVIDENCE_SCHEMA_V1,
  envelopedDocumentSchema(
    VISUAL_EVIDENCE_DOC_TYPE,
    VISUAL_EVIDENCE_SCHEMA_VERSION,
    [...ENVELOPE_HEADER_KEYS, "trigger", "plan", "steps", "gif", "skips", "result"],
    { ...VISUAL_EVIDENCE_BODY_PROPERTIES, steps: visualEvidenceStepsSchema("recorded_at") }
  )
);
var ajv = new import_ajv.default({ allErrors: true, allowUnionTypes: true });
var compiledFeature;
var compiledPlan;
var compiledReview;
var compiledVisualEvidence;
function formatValidationError(error) {
  return `${error.instancePath || "(root)"} ${error.message ?? "invalid"}`;
}
function runValidator(validate, row) {
  if (validate(row)) {
    return [];
  }
  const errors = validate.errors;
  return errors.map(formatValidationError);
}
function validateFeatureRecord(row) {
  if (!compiledFeature) {
    compiledFeature = ajv.compile(FEATURE_SCHEMA);
  }
  return runValidator(compiledFeature, row);
}
function validatePlanRecord(row) {
  if (!compiledPlan) {
    compiledPlan = ajv.compile(PLAN_SCHEMA);
  }
  return runValidator(compiledPlan, row);
}
function validateReviewRecord(row) {
  if (!compiledReview) {
    compiledReview = ajv.compile(REVIEW_SCHEMA);
  }
  return runValidator(compiledReview, row);
}
function validateVisualEvidenceRecord(row) {
  if (!compiledVisualEvidence) {
    compiledVisualEvidence = ajv.compile(VISUAL_EVIDENCE_SCHEMA);
  }
  return runValidator(compiledVisualEvidence, row);
}

// src/stage-evidence/types.ts
init_esm_shims();
var STAGE_EVIDENCE_DOC_TYPE = "paqad.stage-evidence";
var STAGE_EVIDENCE_SCHEMA_VERSION = 3;
var STAGE_EVIDENCE_SCHEMA_V2 = 2;
var STAGE_AGENT_KIND = "stage-agent";
var SPEC_STEP_KIND = "spec-step";
var SPEC_CORRECTION_KIND = "spec-correction";
var COMPLETION_DEFERRED_KIND = "completion-deferred";
var RECORD_REPAIR_KIND = "record-repair";
var STAGE_HANDBACK_KIND = "stage-handback";
var RECIPE_INJECTED_KIND = "recipe-injected";
var SKILL_USED_KIND = "skill-used";
var SLICE_START_KIND = "slice_start";
var SLICE_GATE_KIND = "slice_gate";
var SLICE_DONE_KIND = "slice_done";
var SLICE_END_REFUSED_KIND = "slice_end_refused";
var SLICE_EDIT_ALLOWED_KIND = "slice_edit_allowed";
var HEAVY_RUN_RECLAIM_KIND = "heavy_run_reclaim";
var PROCESS_GROUP_ENDED_KIND = "process_group_ended";
var SLICE_KIND_LIST = [
  SLICE_START_KIND,
  SLICE_GATE_KIND,
  SLICE_DONE_KIND,
  SLICE_END_REFUSED_KIND,
  SLICE_EDIT_ALLOWED_KIND,
  HEAVY_RUN_RECLAIM_KIND,
  PROCESS_GROUP_ENDED_KIND
];
var REPORT_SOURCES = ["handback", "text", "rollout", "none"];
var SPEC_STEP_OUTCOMES = ["complete", "skipped", "redone"];
var STAGE_FAMILY_KIND_LIST = [
  "open",
  "stage_start",
  "stage_end",
  "verify",
  "close"
];
var STAGE_FAMILY_KINDS = new Set(STAGE_FAMILY_KIND_LIST);

export {
  sha256Hex,
  splitLines,
  parseHeadings,
  buildHeadingPath,
  classifySection,
  makeDeterministicGeneratedId,
  normalizeCell,
  UNTITLED_FEATURE_TITLE,
  computeContentHash,
  mintFeatureDirName,
  buildFeatureRecord,
  buildReviewRecord,
  buildPlanRecord,
  ENVELOPE_HEADER_KEYS,
  buildEnvelopeHeader,
  buildDocumentEnvelope,
  stampBundleRow,
  rowRecordedAt,
  documentHashMatches,
  rowHashMatches,
  buildTextHeader,
  renderFrontMatter,
  splitFrontMatter,
  textHashMatches,
  renderHeaderScript,
  toAiBomProperties,
  withReceiptHeader,
  VISUAL_EVIDENCE_DOC_TYPE,
  VISUAL_EVIDENCE_SCHEMA_VERSION,
  AGENT_ATTACHED_JOURNEY,
  ENVELOPE_HEADER_PROPERTIES,
  FEATURE_SCHEMA,
  COST_RECORD_SCHEMA,
  ESTIMATE_SCHEMA,
  validateFeatureRecord,
  validatePlanRecord,
  validateReviewRecord,
  validateVisualEvidenceRecord,
  STAGE_EVIDENCE_DOC_TYPE,
  STAGE_EVIDENCE_SCHEMA_VERSION,
  STAGE_EVIDENCE_SCHEMA_V2,
  STAGE_AGENT_KIND,
  SPEC_STEP_KIND,
  SPEC_CORRECTION_KIND,
  COMPLETION_DEFERRED_KIND,
  RECORD_REPAIR_KIND,
  STAGE_HANDBACK_KIND,
  RECIPE_INJECTED_KIND,
  SKILL_USED_KIND,
  SLICE_START_KIND,
  SLICE_GATE_KIND,
  SLICE_DONE_KIND,
  SLICE_END_REFUSED_KIND,
  SLICE_EDIT_ALLOWED_KIND,
  HEAVY_RUN_RECLAIM_KIND,
  PROCESS_GROUP_ENDED_KIND,
  SLICE_KIND_LIST,
  REPORT_SOURCES,
  SPEC_STEP_OUTCOMES,
  STAGE_FAMILY_KIND_LIST,
  STAGE_FAMILY_KINDS
};
