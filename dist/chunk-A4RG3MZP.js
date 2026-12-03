import { createRequire as __paqadCreateRequire } from 'module'; const require = __paqadCreateRequire(import.meta.url);
import {
  DEFAULT_AGENT_PREFIX,
  DEFAULT_NAMESPACE,
  displayName,
  validBundleConfig
} from "./chunk-JCKVCJWN.js";
import {
  init_esm_shims
} from "./chunk-ALT4ZLQ4.js";

// src/bundle/current.ts
init_esm_shims();
import { existsSync } from "fs";
import { dirname, join, resolve } from "path";
var cachedRoot;
var cachedName;
function findProjectRoot(start) {
  let dir = resolve(start);
  for (; ; ) {
    if (existsSync(join(dir, ".paqad"))) return dir;
    const parent = dirname(dir);
    if (parent === dir) return resolve(start);
    dir = parent;
  }
}
function currentProjectRoot(env = process.env) {
  cachedRoot ??= env.PAQAD_PROJECT_ROOT?.trim() || findProjectRoot(process.cwd());
  return cachedRoot;
}
function currentDisplayName() {
  if (cachedName === void 0) {
    try {
      cachedName = displayName(currentProjectRoot());
    } catch {
      cachedName = "paqad";
    }
  }
  return cachedName;
}
function canonicalAgentName(name, projectRoot = currentProjectRoot()) {
  const config = validBundleConfig(projectRoot);
  let out = name;
  if (config && out.startsWith(`${config.namespace}:`)) {
    out = `${DEFAULT_NAMESPACE}:${out.slice(config.namespace.length + 1)}`;
  }
  const bare = out.startsWith(`${DEFAULT_NAMESPACE}:`) ? out.slice(DEFAULT_NAMESPACE.length + 1) : out;
  const head = out.slice(0, out.length - bare.length);
  if (config && config.agentPrefix !== DEFAULT_AGENT_PREFIX && bare.startsWith(config.agentPrefix)) {
    return `${head}${DEFAULT_AGENT_PREFIX}${bare.slice(config.agentPrefix.length)}`;
  }
  return out;
}

export {
  currentDisplayName,
  canonicalAgentName
};
