import { createRequire as __paqadCreateRequire } from 'module'; const require = __paqadCreateRequire(import.meta.url);
import {
  HEARTBEAT_JSON_SCHEMA
} from "../chunk-MTQ7EYVG.js";
import {
  STAGE_EVIDENCE_SCHEMA,
  STAGE_EVIDENCE_SCHEMA_V1,
  STAGE_EVIDENCE_SCHEMA_V2
} from "../chunk-74M6HLO2.js";
import "../chunk-EWSUQW5Z.js";
import "../chunk-JRBUHAMV.js";
import {
  COST_RECORD_SCHEMA,
  ESTIMATE_SCHEMA,
  FEATURE_SCHEMA
} from "../chunk-LVBP7V3I.js";
import "../chunk-AQVUQC5D.js";
import "../chunk-A4RG3MZP.js";
import "../chunk-42573RTV.js";
import "../chunk-PNIKFPIG.js";
import "../chunk-W4STXZAS.js";
import "../chunk-JCKVCJWN.js";
import "../chunk-DCXI54PW.js";
import "../chunk-QUAFYZKS.js";
import "../chunk-67Y3GIWC.js";
import "../chunk-CHKUF7O2.js";
import "../chunk-7Q6EAGLN.js";
import {
  init_esm_shims
} from "../chunk-ALT4ZLQ4.js";

// src/feature-evidence/read-surface.ts
init_esm_shims();

// src/hud/snapshot-schema.ts
init_esm_shims();
var HUD_SNAPSHOT_SCHEMA_ID = "paqad://schemas/hud-snapshot.json";
var HUD_SNAPSHOT_FORMAT = "paqad.hud/3";
function needs() {
  return (values) => values;
}
function every() {
  return (values) => values;
}
var isNull = { type: "null", nullable: true };
function orNull(schema) {
  return { anyOf: [schema, isNull] };
}
function maybeNull(schema) {
  return { anyOf: [schema, isNull], nullable: true };
}
var text = { type: "string" };
var optionalText = { type: "string", nullable: true };
var nullableText = orNull(text);
var num = { type: "number" };
var optionalNum = { type: "number", nullable: true };
var nullableNum = orNull(num);
var flag = { type: "boolean" };
var optionalFlag = { type: "boolean", nullable: true };
var nullableFlag = orNull(flag);
var texts = { type: "array", items: text };
var optionalTexts = { type: "array", items: text, nullable: true };
var onlyTrue = { type: "boolean", nullable: true, enum: [true, null] };
var tones = every()(["neutral", "working", "needs-you", "good", "warn", "bad"]);
var rungs = every()(["done", "committed", "pr-open"]);
var scopeReasons = every()([
  "qualified",
  "finished",
  "no-active-change",
  "no-change-yet",
  "closed",
  "other-branch",
  "not-feature-route",
  "no-row-this-episode"
]);
var headline = {
  type: "object",
  required: needs()(["text", "tone"]),
  properties: {
    text,
    tone: { type: "string", enum: tones },
    row: optionalNum,
    word: optionalText,
    rung: { type: "string", nullable: true, enum: [...rungs, null] },
    note: optionalText,
    gap: optionalText,
    clock_from: optionalText
  }
};
var workflow = {
  type: "object",
  required: needs()(["name", "started_at", "tokens", "usd", "unpriced"]),
  properties: {
    name: text,
    started_at: nullableText,
    tokens: nullableNum,
    usd: nullableNum,
    unpriced: texts
  }
};
var stage = {
  type: "object",
  required: needs()([
    "stage",
    "state",
    "mandatory",
    "started_at",
    "ended_at",
    "first_started_at",
    "last_ended_at",
    "runs",
    "duration_ms",
    "duration_unreliable",
    "agent",
    "proof_file"
  ]),
  properties: {
    stage: text,
    state: text,
    mandatory: flag,
    started_at: nullableText,
    ended_at: nullableText,
    first_started_at: nullableText,
    last_ended_at: nullableText,
    runs: num,
    duration_ms: nullableNum,
    duration_unreliable: flag,
    agent: nullableText,
    proof_file: nullableText,
    record_gap: onlyTrue,
    no_report: onlyTrue
  }
};
var timelineEntry = {
  type: "object",
  required: needs()(["at", "kind", "stage", "note"]),
  properties: {
    at: text,
    kind: text,
    stage: nullableText,
    note: nullableText,
    agent: optionalText,
    own_agent: optionalFlag,
    duration_ms: optionalNum,
    count: optionalNum,
    picked: optionalNum,
    standing: optionalNum,
    findings: optionalNum,
    verdict: optionalText,
    title: optionalText,
    issue: optionalText,
    decision: optionalText,
    lane: optionalText,
    sha: optionalText,
    subject: optionalText,
    number: optionalNum,
    requirements: optionalNum,
    criteria: optionalNum,
    state: optionalText
  }
};
var seatTokens = {
  type: "object",
  required: needs()(["input", "output", "cache_read", "cache_write", "total"]),
  properties: { input: num, output: num, cache_read: num, cache_write: num, total: num }
};
var trackRecord = {
  type: "object",
  required: needs()(["changes", "changed_spec", "empty", "avg_tokens"]),
  properties: { changes: num, changed_spec: num, empty: num, avg_tokens: num }
};
var SEAT_REQUIRED = [
  "role",
  "reason",
  "origin",
  "state",
  "seated_at",
  "started_at",
  "done_at",
  "budget_tokens",
  "clamped",
  "tokens_estimate",
  "tokens",
  "tokens_exact",
  "findings",
  "late",
  "track_record"
];
var SEAT_PROPERTIES = {
  role: text,
  reason: nullableText,
  origin: nullableText,
  state: { type: "string", enum: every()(["seated", "writing", "done"]) },
  seated_at: nullableText,
  started_at: nullableText,
  done_at: nullableText,
  budget_tokens: nullableNum,
  clamped: nullableFlag,
  tokens_estimate: nullableNum,
  tokens: orNull(seatTokens),
  tokens_exact: flag,
  findings: nullableNum,
  late: flag,
  track_record: orNull(trackRecord)
};
var seat = {
  type: "object",
  required: needs()(SEAT_REQUIRED),
  properties: SEAT_PROPERTIES
};
var chief = {
  type: "object",
  required: needs()([...SEAT_REQUIRED, "verdict"]),
  properties: { ...SEAT_PROPERTIES, verdict: nullableText }
};
function rows(keys) {
  return {
    type: "array",
    items: {
      type: "object",
      required: keys,
      properties: Object.fromEntries(keys.map((key) => [key, text]))
    }
  };
}
var table = {
  type: "object",
  required: needs()([
    "skipped",
    "met_after_freeze",
    "seats",
    "chief",
    "rulings",
    "gaps",
    "questions",
    "credits"
  ]),
  properties: {
    skipped: flag,
    met_after_freeze: flag,
    seats: { type: "array", items: seat },
    chief: orNull(chief),
    rulings: orNull({
      type: "object",
      required: needs()([
        "accepted",
        "declined",
        "conflicts",
        "merged",
        "renames",
        "settled"
      ]),
      properties: {
        accepted: texts,
        declined: rows(["id", "reason"]),
        conflicts: rows(["target", "recommendation", "rationale"]),
        merged: rows(["target", "merged_claim", "rationale"]),
        renames: rows(["id", "target"]),
        settled: rows(["target", "chosen", "source"])
      }
    }),
    gaps: {
      type: "array",
      items: {
        type: "object",
        required: needs()(["area", "why_it_matters", "question"]),
        properties: { area: text, why_it_matters: text, question: nullableText }
      }
    },
    questions: orNull({
      type: "object",
      required: needs()(["asked", "auto_answered"]),
      properties: { asked: num, auto_answered: rows(["question", "source"]) }
    }),
    credits: {
      type: "array",
      items: {
        type: "object",
        required: needs()(["line", "roles"]),
        properties: { line: text, roles: texts }
      }
    }
  }
};
var claim = {
  oneOf: [
    {
      type: "object",
      required: needs()(["kind", "proof", "label", "verdict", "test_id"]),
      properties: {
        kind: { type: "string", const: "fix-proof" },
        proof: {
          type: "string",
          enum: every()([
            "none",
            "red",
            "red-green",
            "green-only",
            "not-reproduced",
            "held"
          ])
        },
        label: text,
        verdict: { type: "string", enum: ["pass", "inconclusive"] },
        test_id: nullableText
      }
    },
    {
      type: "object",
      required: needs()(["kind", "id", "label", "test_id", "verdict"]),
      properties: {
        kind: { type: "string", const: "acceptance" },
        id: text,
        label: text,
        test_id: nullableText,
        verdict: { type: "string", enum: ["pass", "mapped", "missing"] }
      }
    }
  ]
};
var gate = {
  type: "object",
  required: needs()(["name", "required", "strength", "verdict"]),
  properties: {
    name: text,
    required: flag,
    strength: orNull({
      type: "string",
      enum: ["deterministic", "llm-judged", null]
    }),
    verdict: {
      type: "string",
      enum: every()([
        "pass",
        "fail",
        "inconclusive",
        "not-required",
        "did-not-run",
        "pending",
        "not-judged"
      ])
    },
    owner: {
      type: "string",
      nullable: true,
      enum: [...every()(["work", "paqad-record"]), null]
    }
  }
};
var hudFlag = {
  type: "object",
  required: needs()(["id", "text"]),
  properties: { id: text, text }
};
var lineRange = {
  type: "object",
  required: ["start", "end"],
  properties: { start: num, end: num }
};
var ruleFinding = {
  type: "object",
  required: needs()(["rule_id", "file", "line", "message", "severity"]),
  properties: { rule_id: text, file: text, line: nullableNum, message: text, severity: text }
};
var nearCopy = {
  type: "object",
  required: needs()([
    "file",
    "line_range",
    "matched_file",
    "matched_symbol",
    "matched_line_range",
    "similarity",
    "matched_callers",
    "kind"
  ]),
  properties: {
    file: text,
    line_range: lineRange,
    matched_file: text,
    matched_symbol: nullableText,
    matched_line_range: lineRange,
    similarity: num,
    matched_callers: num,
    kind: { type: "string", enum: ["deterministic", "heuristic"] }
  }
};
function scan(items) {
  return {
    type: "object",
    required: needs()([
      "status",
      "total",
      "counts",
      "blocking",
      "from_cache",
      "items",
      "overflow",
      "recorded_at"
    ]),
    properties: {
      status: { type: "string", enum: ["open", "clean", "did not run"] },
      total: nullableNum,
      counts: orNull({
        type: "object",
        required: [],
        additionalProperties: num
      }),
      blocking: flag,
      from_cache: flag,
      items: orNull({ type: "array", items }),
      overflow: num,
      recorded_at: nullableText
    }
  };
}
var rulesScan = scan(ruleFinding);
var nearCopiesScan = scan(nearCopy);
var lastBlock = {
  type: "object",
  required: needs()([
    "rule",
    "title",
    "file",
    "tool_use_id",
    "managed",
    "sole",
    "at",
    "diff",
    "token",
    "used",
    "allowed_once",
    "session"
  ]),
  properties: {
    rule: text,
    title: nullableText,
    file: text,
    tool_use_id: nullableText,
    managed: flag,
    sole: flag,
    at: text,
    diff: text,
    token: text,
    used: flag,
    allowed_once: flag,
    session: text
  }
};
var deliveryPlan = {
  type: "object",
  required: needs()(["commit", "push", "pr", "ci", "merge", "reason"]),
  properties: { commit: flag, push: flag, pr: flag, ci: flag, merge: flag, reason: nullableText }
};
var planProgress = {
  type: "object",
  required: needs()(["steps", "done"]),
  properties: { steps: num, done: num }
};
var commitGroup = {
  type: "object",
  required: needs()(["count", "tickets", "merges", "untagged"]),
  properties: { count: num, tickets: texts, merges: num, untagged: num }
};
var prStates = every()(["open", "merged", "closed"]);
var push = {
  type: "object",
  required: needs()(["state", "branch", "sha", "at"]),
  properties: {
    state: { type: "string", enum: ["pushed", "failed"] },
    branch: nullableText,
    sha: nullableText,
    at: text
  }
};
var pr = {
  type: "object",
  required: needs()(["number", "url", "draft", "at"]),
  properties: {
    number: nullableNum,
    url: nullableText,
    draft: nullableFlag,
    state: { type: "string", nullable: true, enum: [...prStates, null] },
    head_sha: optionalText,
    title: optionalText,
    changed_files: optionalNum,
    additions: optionalNum,
    deletions: optionalNum,
    first_at: optionalText,
    at: text
  }
};
var ciJob = {
  type: "object",
  required: needs()(["status", "conclusion", "started_at", "completed_at"]),
  properties: {
    status: nullableText,
    conclusion: nullableText,
    started_at: nullableText,
    completed_at: nullableText
  }
};
var ci = {
  type: "object",
  required: needs()(["sha", "state", "done", "total", "reason", "source", "at"]),
  properties: {
    sha: nullableText,
    state: {
      type: "string",
      enum: every()(["pass", "fail", "pending", "unknown"])
    },
    done: nullableNum,
    total: nullableNum,
    reason: nullableText,
    source: { type: "string", enum: ["deliver", "ci-gate", "stop-check"] },
    jobs: { type: "array", nullable: true, items: ciJob },
    at: text
  }
};
var diff = {
  type: "object",
  required: needs()(["additions", "deletions", "partial"]),
  properties: { additions: num, deletions: num, partial: flag }
};
var shipCommit = {
  type: "object",
  required: needs()(["sha", "subject", "own"]),
  properties: { sha: text, subject: text, own: nullableFlag }
};
var ship = {
  type: "object",
  required: needs()([
    "commits",
    "commit_list",
    "commit_decision",
    "merge_commit",
    "push",
    "push_current",
    "pr",
    "pr_state",
    "pr_title",
    "pr_files",
    "pr_additions",
    "pr_deletions",
    "ci",
    "ci_read_at",
    "all_green",
    "merged",
    "own",
    "inherited",
    "inherited_count",
    "files_changed",
    "diff"
  ]),
  properties: {
    commits: num,
    commit_list: { type: "array", items: shipCommit },
    commit_decision: nullableText,
    merge_commit: nullableText,
    push: orNull(push),
    push_current: flag,
    pr: orNull(pr),
    pr_state: orNull({ type: "string", enum: prStates }),
    pr_title: nullableText,
    pr_files: nullableNum,
    pr_additions: nullableNum,
    pr_deletions: nullableNum,
    ci: orNull(ci),
    ci_read_at: nullableText,
    all_green: flag,
    merged: flag,
    own: orNull(commitGroup),
    inherited: orNull(commitGroup),
    inherited_count: num,
    files_changed: nullableNum,
    diff: orNull(diff)
  }
};
var signoff = {
  type: "object",
  required: needs()(["state", "ref", "posted_at", "checked_at", "link"]),
  properties: {
    state: {
      type: "string",
      enum: every()([
        "pending",
        "writing",
        ...every()([
          "awaiting_sign_off",
          "approved",
          "changes_requested",
          "skipped",
          "not_posted"
        ])
      ])
    },
    ref: nullableText,
    posted_at: nullableText,
    checked_at: nullableText,
    link: nullableText
  }
};
var verdictKinds = every()(["pass", "fail", "inconclusive"]);
var verdict = {
  type: "object",
  required: needs()([
    "schema",
    "session_id",
    "change",
    "word",
    "kind",
    "passed",
    "reasons",
    "written_at"
  ]),
  properties: {
    schema: { type: "string", const: "paqad.hud-verdict/1" },
    session_id: text,
    change: nullableText,
    word: text,
    kind: { type: "string", enum: verdictKinds },
    passed: flag,
    reasons: texts,
    work_kind: { type: "string", nullable: true, enum: [...verdictKinds, null] },
    work_reasons: optionalTexts,
    record_gaps: optionalTexts,
    written_at: text
  }
};
var costLine = {
  type: "object",
  required: ["tokens", "usd"],
  properties: { tokens: seatTokens, usd: nullableNum }
};
var stageCost = {
  type: "object",
  required: needs()(["tokens", "usd", "stage"]),
  properties: { ...costLine.properties, stage: text }
};
var expertCost = {
  type: "object",
  required: needs()(["tokens", "usd", "role", "exact"]),
  properties: { ...costLine.properties, role: text, exact: flag }
};
var chiefCost = {
  type: "object",
  required: needs()(["tokens", "usd", "exact"]),
  properties: { ...costLine.properties, exact: flag }
};
var cost = {
  type: "object",
  required: needs()([
    "computed_at",
    "window",
    "scope",
    "price_table_date",
    "price_source",
    "basis",
    "label",
    "plan_note",
    "tokens",
    "usd",
    "unpriced_models",
    "by_stage",
    "by_expert",
    "chief",
    "not_counted",
    "live"
  ]),
  properties: {
    computed_at: text,
    window: {
      type: "object",
      required: needs()(["from", "to", "sealed", "sealed_by"]),
      properties: {
        from: text,
        to: text,
        sealed: flag,
        sealed_by: orNull({ type: "string", enum: ["receipt", "close"] })
      }
    },
    scope: { type: "string", enum: every()(["change", "whole-session"]) },
    price_table_date: text,
    price_source: text,
    basis: text,
    label: text,
    plan_note: text,
    tokens: seatTokens,
    usd: nullableNum,
    unpriced_models: texts,
    by_stage: { type: "array", items: stageCost },
    by_expert: { type: "array", items: expertCost },
    chief: orNull(chiefCost),
    not_counted: texts,
    live: flag
  }
};
var techDebtEntry = {
  type: "object",
  required: needs()(["id", "title", "kind", "severity"]),
  properties: { id: text, title: text, kind: text, severity: text }
};
var startPoint = {
  type: "object",
  required: needs()(["source", "base", "files_known"]),
  properties: {
    source: {
      type: "string",
      enum: every()(["start_commit", "fork-point", "fallback-base"])
    },
    base: nullableText,
    files_known: flag
  }
};
var proofStep = {
  type: "object",
  required: needs()(["id", "words", "detail", "state"]),
  properties: {
    id: text,
    words: text,
    detail: nullableText,
    state: {
      type: "string",
      enum: every()(["done", "failed", "not-yet"])
    }
  }
};
var proofGate = {
  type: "object",
  required: needs()(["code", "words", "state"]),
  properties: {
    code: text,
    words: text,
    state: {
      type: "string",
      enum: every()([
        "pass",
        "fail",
        "inconclusive",
        "did-not-run",
        "not-required",
        "not-judged"
      ])
    }
  }
};
var stageRun = {
  type: "object",
  required: needs()([
    "agent",
    "recipe",
    "report",
    "tone",
    "turns",
    "tokens_used",
    "counting",
    "runs",
    "needs_look",
    "footnote",
    "line",
    "short_line"
  ]),
  properties: {
    agent: nullableText,
    recipe: text,
    report: text,
    tone: { type: "string", enum: every()(["fail", "cau", "dim"]) },
    turns: nullableNum,
    tokens_used: nullableNum,
    counting: flag,
    runs: num,
    needs_look: flag,
    footnote: nullableText,
    line: text,
    short_line: text
  }
};
var stageProof = {
  type: "object",
  required: needs()(["stage", "words", "state", "steps", "gates"]),
  properties: {
    stage: text,
    words: text,
    state: text,
    steps: { type: "array", items: proofStep },
    gates: { type: "array", items: proofGate },
    run: maybeNull(stageRun)
  }
};
var closedChange = {
  type: "object",
  required: needs()(["closed_at", "word", "new_commits"]),
  properties: { closed_at: text, word: nullableText, new_commits: num }
};
var usageStop = {
  type: "object",
  required: needs()([
    "error",
    "change",
    "stage",
    "stopped_at",
    "resets_at",
    "auto_resume"
  ]),
  properties: {
    error: { type: "string", const: "rate_limit" },
    change: text,
    stage: text,
    stopped_at: text,
    resets_at: nullableText,
    auto_resume: flag
  }
};
var estimateFigures = {
  type: "object",
  required: needs()(["wall_ms", "tokens", "usd"]),
  properties: { wall_ms: num, tokens: num, usd: num }
};
var estimate = {
  type: "object",
  required: needs()(["total", "basis_line", "lines"]),
  properties: {
    total: {
      type: "object",
      required: ["low", "high"],
      properties: { low: estimateFigures, high: estimateFigures }
    },
    basis_line: text,
    lines: { type: "array", items: text }
  }
};
var cardStages = {
  type: "array",
  items: {
    type: "object",
    required: ["label", "state", "mark"],
    properties: { label: text, state: text, mark: text }
  }
};
var onboarding = {
  type: "object",
  required: needs()([
    "run_id",
    "status",
    "headline",
    "status_line",
    "alt",
    "stages"
  ]),
  properties: {
    run_id: nullableText,
    status: text,
    headline: text,
    status_line: nullableText,
    alt: text,
    stages: cardStages
  }
};
var reviewHeadline = {
  type: "object",
  required: needs()(["row", "text", "signal"]),
  properties: {
    row: {
      type: "string",
      enum: every()(["R0", "R1", "R2", "R3", "F1", "F2", "F3", "F4"])
    },
    text,
    signal: {
      type: "string",
      enum: every()(["muted", "accent", "caution", "fail"])
    }
  }
};
var review = {
  type: "object",
  required: needs()([
    "kind",
    "route",
    "word",
    "run_id",
    "status",
    "headline",
    "status_line",
    "alt",
    "stages",
    "findings",
    "leads",
    "leads_note",
    "gaps",
    "resume_prompt",
    "updated_at",
    "finished_at"
  ]),
  properties: {
    kind: { type: "string", enum: every()(["security", "design"]) },
    route: text,
    word: text,
    run_id: text,
    status: {
      type: "string",
      enum: every()([
        "not_started",
        "running",
        "between",
        "stopped",
        "abandoned",
        "finished"
      ])
    },
    headline: reviewHeadline,
    status_line: nullableText,
    alt: text,
    stages: cardStages,
    findings: {
      type: "object",
      required: needs()([
        "critical",
        "high",
        "medium",
        "low",
        "info",
        "confirmed",
        "serious"
      ]),
      properties: {
        critical: num,
        high: num,
        medium: num,
        low: num,
        info: num,
        confirmed: num,
        serious: num
      }
    },
    leads: num,
    leads_note: nullableText,
    gaps: rows(["code", "stage", "say"]),
    resume_prompt: text,
    updated_at: text,
    finished_at: nullableText
  }
};
var HUD_SNAPSHOT_JSON_SCHEMA = {
  $id: HUD_SNAPSHOT_SCHEMA_ID,
  type: "object",
  required: needs()([
    "schema",
    "session_id",
    "generated_at",
    "scope",
    "workflow",
    "active",
    "route",
    "lane",
    "lane_reason",
    "headline",
    "change",
    "paused",
    "stages",
    "timeline",
    "table",
    "claims",
    "gates",
    "gates_expected",
    "flags",
    "rules",
    "findings",
    "decisions",
    "questions",
    "last_block",
    "delivery_plan",
    "plan",
    "ship",
    "signoff",
    "verdict",
    "receipt",
    "evidence_expected",
    "isolation",
    "cost",
    "tech_debt",
    "rule_overrides"
  ]),
  properties: {
    display_name: { type: "string", nullable: true, maxLength: 40 },
    onboarding: maybeNull(onboarding),
    review: maybeNull(review),
    schema: { type: "string", const: HUD_SNAPSHOT_FORMAT },
    session_id: text,
    generated_at: text,
    scope: {
      type: "object",
      required: needs()(["qualified", "reason"]),
      properties: {
        qualified: flag,
        reason: { type: "string", enum: scopeReasons },
        branch: optionalText
      }
    },
    workflow: orNull(workflow),
    active: flag,
    route: nullableText,
    lane: nullableText,
    lane_stages: optionalTexts,
    lane_reason: nullableText,
    headline,
    change: orNull({
      type: "object",
      required: needs()([
        "dir",
        "id",
        "issue",
        "title",
        "branch",
        "status"
      ]),
      properties: {
        dir: text,
        id: nullableText,
        issue: nullableText,
        title: nullableText,
        branch: nullableText,
        status: nullableText
      }
    }),
    paused: {
      type: "array",
      items: {
        type: "object",
        required: needs()(["workflow", "lane"]),
        properties: { workflow: text, lane: nullableText }
      }
    },
    stages: { type: "array", items: stage },
    timeline: { type: "array", items: timelineEntry },
    table: orNull(table),
    claims: { type: "array", items: claim },
    gates: { type: "array", items: gate },
    gates_expected: texts,
    flags: { type: "array", items: hudFlag },
    rules: {
      type: "object",
      required: needs()(["recorded", "applicable", "loaded_at"]),
      properties: { recorded: flag, applicable: nullableNum, loaded_at: nullableText }
    },
    findings: orNull({
      type: "object",
      required: needs()(["rules", "near_copies"]),
      properties: { rules: rulesScan, near_copies: nearCopiesScan }
    }),
    decisions: {
      type: "object",
      required: needs()(["pending", "resolved"]),
      properties: {
        pending: rows(["id", "category", "question"]),
        resolved: num
      }
    },
    questions: orNull({
      type: "object",
      required: needs()([
        "asked",
        "answered",
        "auto_answered",
        "deferred"
      ]),
      properties: { asked: num, answered: num, auto_answered: num, deferred: num }
    }),
    last_block: orNull(lastBlock),
    delivery_plan: orNull(deliveryPlan),
    plan: orNull(planProgress),
    ship: orNull(ship),
    signoff: orNull(signoff),
    verdict: orNull(verdict),
    receipt: orNull({
      type: "object",
      required: needs()(["path"]),
      properties: { path: text }
    }),
    evidence_expected: {
      type: "array",
      items: {
        type: "object",
        required: needs()([
          "file",
          "expectation",
          "present"
        ]),
        properties: {
          file: text,
          expectation: {
            type: "string",
            enum: every()([
              "always",
              "on here",
              "if present",
              "off here"
            ])
          },
          present: flag
        }
      }
    },
    isolation: orNull({
      type: "object",
      required: needs()([
        "status",
        "stages",
        "tokens_not_recarried"
      ]),
      properties: { status: text, stages: num, tokens_not_recarried: num }
    }),
    cost: orNull(cost),
    tech_debt: orNull({
      type: "object",
      required: needs()(["raised"]),
      properties: { raised: { type: "array", items: techDebtEntry } }
    }),
    rule_overrides: orNull({
      type: "array",
      items: rows(["rule", "file", "by", "at"]).items
    }),
    record_gaps: optionalTexts,
    repairs: {
      type: "array",
      nullable: true,
      items: {
        type: "object",
        required: needs()(["what", "at"]),
        properties: { what: text, at: nullableText }
      }
    },
    rung: { type: "string", nullable: true, enum: [...rungs, null] },
    verdict_stale: onlyTrue,
    start_point: maybeNull(startPoint),
    proof: { type: "array", nullable: true, items: stageProof },
    ledger_note: optionalText,
    closed_change: { ...closedChange, nullable: true },
    usage_stop: { ...usageStop, nullable: true },
    estimate: { ...estimate, nullable: true }
  }
};

// src/feature-evidence/read-surface.ts
var READ_SURFACE_SCHEMA_DIR = "runtime/schemas/read-surface";
var READ_SURFACE_SCHEMA_SUFFIX = ".schema.json";
var SCHEMA_MAP_KEYS = /* @__PURE__ */ new Set(["properties", "patternProperties", "$defs", "definitions"]);
var SCHEMA_KEYS = /* @__PURE__ */ new Set([
  "items",
  "additionalProperties",
  "not",
  "if",
  "then",
  "else",
  "contains",
  "propertyNames"
]);
var SCHEMA_LIST_KEYS = /* @__PURE__ */ new Set(["allOf", "anyOf", "oneOf"]);
function isNode(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function isNullOnly(value) {
  return isNode(value) && value.type === "null" && Object.keys(value).length === 1;
}
function withNull(node) {
  const next = { ...node };
  const type = next.type;
  next.type = Array.isArray(type) ? [...type.filter((entry) => entry !== "null"), "null"] : [type, "null"];
  if (Array.isArray(next.enum) && !next.enum.includes(null)) {
    next.enum = [...next.enum, null];
  }
  return next;
}
function canTakeNull(node) {
  return (typeof node.type === "string" || Array.isArray(node.type)) && !("const" in node);
}
function collapseNullable(node) {
  const options = node.anyOf;
  if (!Array.isArray(options) || options.length !== 2 || Object.keys(node).length !== 1) {
    return node;
  }
  const nullAt = options.findIndex(isNullOnly);
  if (nullAt === -1) return node;
  const other = options[1 - nullAt];
  return isNode(other) && canTakeNull(other) ? withNull(other) : node;
}
function applyNullable(node) {
  if (node.nullable !== true) return node;
  const rest = { ...node };
  delete rest.nullable;
  if (rest.type === "null") return rest;
  if (Array.isArray(rest.anyOf) && rest.anyOf.some(isNullOnly)) return rest;
  if (canTakeNull(rest)) return withNull(rest);
  return { anyOf: [rest, { type: "null" }] };
}
function toReaderNode(value) {
  if (!isNode(value)) return value;
  const out = {};
  for (const [key, child] of Object.entries(value)) {
    if (key === "$id") continue;
    if (key === "additionalProperties" && child === false) continue;
    if (SCHEMA_MAP_KEYS.has(key) && isNode(child)) {
      out[key] = Object.fromEntries(
        Object.entries(child).map(([name, schema]) => [name, toReaderNode(schema)])
      );
    } else if (SCHEMA_LIST_KEYS.has(key) && Array.isArray(child)) {
      out[key] = child.map(toReaderNode);
    } else if (SCHEMA_KEYS.has(key)) {
      out[key] = toReaderNode(child);
    } else {
      out[key] = child;
    }
  }
  return collapseNullable(applyNullable(out));
}
function toReaderSchema(schema) {
  return toReaderNode(schema);
}
function versionGate(version) {
  return {
    type: "object",
    required: ["schema_version"],
    properties: { schema_version: { const: version } }
  };
}
function stageEvidenceRowSchema() {
  return {
    if: versionGate(1),
    then: STAGE_EVIDENCE_SCHEMA_V1,
    else: {
      if: versionGate(2),
      then: STAGE_EVIDENCE_SCHEMA_V2,
      else: STAGE_EVIDENCE_SCHEMA
    }
  };
}
function published(name, title, source, schema) {
  return {
    name,
    file: `${name}${READ_SURFACE_SCHEMA_SUFFIX}`,
    schema: {
      $id: `paqad://schemas/${name}.json`,
      title,
      description: `Generated from ${source} by scripts/build-read-surface-schemas.mjs. Do not edit by hand. Reader rules: READER-RULES.md beside this file.`,
      ...toReaderSchema(schema)
    }
  };
}
function readSurfaceSchemas() {
  return [
    published(
      "cost",
      "Change cost (cost.json in a change bundle)",
      "src/feature-evidence/schema.ts COST_RECORD_SCHEMA",
      COST_RECORD_SCHEMA
    ),
    published(
      "estimate",
      "Change estimate (estimate.json in a change bundle)",
      "src/feature-evidence/schema.ts ESTIMATE_SCHEMA",
      ESTIMATE_SCHEMA
    ),
    published(
      "feature",
      "Change record (feature.json in a change bundle)",
      "src/feature-evidence/schema.ts FEATURE_SCHEMA",
      FEATURE_SCHEMA
    ),
    published(
      "heartbeat",
      "Session heartbeat (.paqad/session/hud/<session>.live)",
      "src/health/heartbeat-liveness.ts HEARTBEAT_JSON_SCHEMA",
      HEARTBEAT_JSON_SCHEMA
    ),
    published(
      "hud-snapshot",
      "HUD snapshot (.paqad/session/hud/<session>.json)",
      "src/hud/snapshot-schema.ts HUD_SNAPSHOT_JSON_SCHEMA",
      HUD_SNAPSHOT_JSON_SCHEMA
    ),
    published(
      "stage-evidence",
      "Stage ledger row (one line of stage-evidence.jsonl in a change bundle)",
      "src/stage-evidence/schema.ts STAGE_EVIDENCE_SCHEMA, _V2 and _V1",
      stageEvidenceRowSchema()
    )
  ];
}
function renderReadSurfaceSchema(entry) {
  return `${JSON.stringify(entry.schema, null, 2)}
`;
}
export {
  READ_SURFACE_SCHEMA_DIR,
  READ_SURFACE_SCHEMA_SUFFIX,
  readSurfaceSchemas,
  renderReadSurfaceSchema,
  toReaderSchema
};
