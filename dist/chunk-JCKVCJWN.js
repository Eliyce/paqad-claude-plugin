import { createRequire as __paqadCreateRequire } from 'module'; const require = __paqadCreateRequire(import.meta.url);
import {
  require_dist
} from "./chunk-DCXI54PW.js";
import {
  __toESM,
  init_esm_shims
} from "./chunk-ALT4ZLQ4.js";

// src/bundle/config.ts
init_esm_shims();
var import_yaml = __toESM(require_dist(), 1);
import { readFileSync } from "fs";
import { join } from "path";
var BUNDLE_CONFIG_PATH = ".paqad/configs/bundle.yaml";
var DEFAULT_DISPLAY_NAME = "paqad";
var DEFAULT_PLUGIN_ID = "paqad@eliyce";
var DEFAULT_MARKETPLACE_KEY = "eliyce";
var DEFAULT_MARKETPLACE_REPO = "Eliyce/paqad-claude-plugin";
var DEFAULT_AGENT_PREFIX = "paqad-";
var DEFAULT_NAMESPACE = "paqad";
var DISPLAY_NAME_MAX = 40;
var PLUGIN_ID_RE = /^[a-z0-9-]+@[a-z0-9-]+$/;
var KEY_RE = /^[a-z0-9-]+$/;
var REPO_RE = /^[A-Za-z0-9][A-Za-z0-9_.-]*\/[A-Za-z0-9][A-Za-z0-9_.-]*$/;
var PREFIX_RE = /^[a-z0-9][a-z0-9-]*-$/;
var SEMVER_RE = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(-[0-9A-Za-z.-]+)?$/;
var DISPLAY_BAD_RE = /[`*_[\]<>#|\\$]/;
function hasControlCharacter(value) {
  return [...value].some((ch) => {
    const code = ch.charCodeAt(0);
    return code < 32 || code === 127;
  });
}
function refusalWarning(field) {
  return `${BUNDLE_CONFIG_PATH} was refused: ${field} is not valid. None of its settings are used until it is fixed.`;
}
function asText(value) {
  if (typeof value === "string") return value;
  if (typeof value === "number") return String(value);
  return void 0;
}
function isExactSemver(value) {
  return typeof value === "string" && SEMVER_RE.test(value);
}
function isValidDisplayName(value) {
  return typeof value === "string" && value.trim() !== "" && value === value.trim() && value.length <= DISPLAY_NAME_MAX && !DISPLAY_BAD_RE.test(value) && !hasControlCharacter(value);
}
function isValidRepo(value) {
  return typeof value === "string" && REPO_RE.test(value) && !value.split("/").includes("..");
}
function validateBundleFields(fields) {
  const bad = (field) => ({
    status: "invalid",
    field,
    warning: refusalWarning(field)
  });
  if (asText(fields.schema_version) !== "1") return bad("schema_version");
  if (!isValidDisplayName(fields.display_name)) return bad("display_name");
  const pluginId = fields.plugin_id;
  if (typeof pluginId !== "string" || !PLUGIN_ID_RE.test(pluginId)) return bad("plugin_id");
  const key = fields.marketplace_key;
  if (typeof key !== "string" || !KEY_RE.test(key)) return bad("marketplace.key");
  if (fields.marketplace_source !== "github") return bad("marketplace.source.source");
  if (!isValidRepo(fields.marketplace_repo)) return bad("marketplace.source.repo");
  let agentPrefix2 = DEFAULT_AGENT_PREFIX;
  if (fields.agent_prefix !== void 0 && fields.agent_prefix !== null) {
    if (typeof fields.agent_prefix !== "string" || !PREFIX_RE.test(fields.agent_prefix)) {
      return bad("agent_prefix");
    }
    agentPrefix2 = fields.agent_prefix;
  }
  let managedVersion2;
  if (fields.managed_version !== void 0 && fields.managed_version !== null) {
    const version = asText(fields.managed_version);
    if (!isExactSemver(version)) return bad("managed_version");
    managedVersion2 = version;
  }
  const config = {
    schemaVersion: 1,
    displayName: fields.display_name,
    pluginId,
    marketplaceKey: key,
    marketplaceRepo: fields.marketplace_repo,
    agentPrefix: agentPrefix2,
    namespace: pluginId.slice(0, pluginId.indexOf("@"))
  };
  if (managedVersion2 !== void 0) config.managedVersion = managedVersion2;
  return { status: "valid", config };
}
function record(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value) ? value : {};
}
function parseBundleConfigText(text) {
  let doc;
  try {
    doc = import_yaml.default.parse(text);
  } catch {
    return {
      status: "invalid",
      field: "schema_version",
      warning: refusalWarning("schema_version")
    };
  }
  const top = record(doc);
  if (/^marketplace:[ \t]*[{[]/m.test(text)) {
    return {
      status: "invalid",
      field: "marketplace.key",
      warning: refusalWarning("marketplace.key")
    };
  }
  if (/^[ \t]+source:[ \t]*[{[]/m.test(text)) {
    return {
      status: "invalid",
      field: "marketplace.source.source",
      warning: refusalWarning("marketplace.source.source")
    };
  }
  const market = record(top.marketplace);
  const source = record(market.source);
  return validateBundleFields({
    schema_version: top.schema_version,
    display_name: top.display_name,
    plugin_id: top.plugin_id,
    marketplace_key: market.key,
    marketplace_source: source.source,
    marketplace_repo: source.repo,
    agent_prefix: top.agent_prefix,
    managed_version: top.managed_version
  });
}
function readBundleConfig(projectRoot) {
  let text;
  try {
    text = readFileSync(join(projectRoot, BUNDLE_CONFIG_PATH), "utf8");
  } catch {
    return { status: "absent" };
  }
  return parseBundleConfigText(text);
}
function validBundleConfig(projectRoot) {
  const read = readBundleConfig(projectRoot);
  return read.status === "valid" ? read.config : void 0;
}
function displayName(projectRoot) {
  return validBundleConfig(projectRoot)?.displayName ?? DEFAULT_DISPLAY_NAME;
}
function agentPrefix(projectRoot) {
  return validBundleConfig(projectRoot)?.agentPrefix ?? DEFAULT_AGENT_PREFIX;
}
function pluginNamespace(projectRoot) {
  return validBundleConfig(projectRoot)?.namespace ?? DEFAULT_NAMESPACE;
}
function managedVersion(projectRoot) {
  return validBundleConfig(projectRoot)?.managedVersion;
}
var DEFAULT_PLUGIN_IDENTITY = Object.freeze({
  pluginId: DEFAULT_PLUGIN_ID,
  marketplaceKey: DEFAULT_MARKETPLACE_KEY,
  marketplaceRepo: DEFAULT_MARKETPLACE_REPO
});
function pluginIdentity(projectRoot) {
  const config = validBundleConfig(projectRoot);
  if (!config) return DEFAULT_PLUGIN_IDENTITY;
  return {
    pluginId: config.pluginId,
    marketplaceKey: config.marketplaceKey,
    marketplaceRepo: config.marketplaceRepo
  };
}
function bundleSlug(pluginId) {
  const slug = pluginId.toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "");
  return slug === "" ? "bundle" : slug;
}
function bundleLinkReference(pluginId) {
  return `~/.paqad-ai/bundles/${bundleSlug(pluginId)}/current`;
}

export {
  DEFAULT_DISPLAY_NAME,
  DEFAULT_PLUGIN_ID,
  DEFAULT_MARKETPLACE_KEY,
  DEFAULT_MARKETPLACE_REPO,
  DEFAULT_AGENT_PREFIX,
  DEFAULT_NAMESPACE,
  readBundleConfig,
  validBundleConfig,
  displayName,
  agentPrefix,
  pluginNamespace,
  managedVersion,
  DEFAULT_PLUGIN_IDENTITY,
  pluginIdentity,
  bundleSlug,
  bundleLinkReference
};
