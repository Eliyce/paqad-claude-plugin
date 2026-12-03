import { createRequire as __paqadCreateRequire } from 'module'; const require = __paqadCreateRequire(import.meta.url);
import {
  releaseLock,
  tryAcquireLock
} from "./chunk-JRBUHAMV.js";
import {
  sleepSync
} from "./chunk-W4STXZAS.js";
import {
  init_esm_shims
} from "./chunk-ALT4ZLQ4.js";

// src/core/fs/file-lock.ts
init_esm_shims();
import { randomBytes } from "crypto";
import {
  existsSync,
  mkdirSync,
  readdirSync,
  renameSync,
  rmdirSync,
  statSync,
  unlinkSync,
  utimesSync,
  writeFileSync
} from "fs";
import { dirname, join } from "path";
var FileLockTimeoutError = class extends Error {
  constructor(lockDir, timeoutMs) {
    super(
      `could not take the lock ${lockDir} within ${timeoutMs} ms; another paqad process holds it. Retry the command; if no other paqad command is running, remove that directory.`
    );
    this.name = "FileLockTimeoutError";
  }
};
function withFileLockSync(lockDir, fn, options = {}) {
  const timeoutMs = options.timeoutMs ?? 15e3;
  const staleMs = options.staleMs ?? 1e4;
  const retryMs = options.retryMs ?? 20;
  const now = options.now ?? Date.now;
  const sleep = options.sleep ?? sleepSync;
  const deadline = now() + timeoutMs;
  for (; ; ) {
    const outcome = tryAcquireLock(lockDir, { staleLockMs: staleMs, now });
    if (outcome.acquired) break;
    if (now() >= deadline) throw new FileLockTimeoutError(lockDir, timeoutMs);
    sleep(retryMs);
  }
  try {
    return fn();
  } finally {
    releaseLock(lockDir);
  }
}
var OWNER_PREFIX = "owner-";
var CLAIM_PREFIX = "claim-";
var FileLockLostError = class extends Error {
  constructor(lockDir) {
    super(`the lock ${lockDir} was taken over while this process was paused`);
    this.name = "FileLockLostError";
  }
};
function uniqueName(prefix) {
  return `${prefix}${process.pid}-${randomBytes(6).toString("hex")}`;
}
function processIsGone(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return false;
  } catch (error) {
    return error.code === "ESRCH";
  }
}
function holderIsDead(name) {
  return processIsGone(Number(name.slice(OWNER_PREFIX.length).split("-")[0]));
}
function tryTakeOwned(lockDir) {
  try {
    mkdirSync(lockDir);
  } catch {
    return null;
  }
  const owner = uniqueName(OWNER_PREFIX);
  try {
    writeFileSync(join(lockDir, owner), "");
    if (readdirSync(lockDir).length === 1) return ownedLock(lockDir, owner);
    unlinkSync(join(lockDir, owner));
    rmdirSync(lockDir);
  } catch {
  }
  return null;
}
function ownedLock(lockDir, owner) {
  const token = join(lockDir, owner);
  return {
    assertHeld() {
      try {
        const at = /* @__PURE__ */ new Date();
        utimesSync(lockDir, at, at);
      } catch {
      }
      if (!existsSync(token)) throw new FileLockLostError(lockDir);
    },
    release() {
      try {
        unlinkSync(token);
        rmdirSync(lockDir);
      } catch {
      }
    },
    movedTo: (moved) => ownedLock(moved, owner)
  };
}
function reclaimIfStale(lockDir, staleMs, now) {
  let names;
  let aged;
  try {
    names = readdirSync(lockDir);
    aged = now() - statSync(lockDir).mtimeMs > staleMs;
  } catch {
    return;
  }
  const owners = names.filter((name) => name.startsWith(OWNER_PREFIX));
  if (!aged && !(owners.length > 0 && owners.every(holderIsDead))) return;
  const claims = names.filter((name) => name.startsWith(CLAIM_PREFIX));
  try {
    for (const owner of owners) {
      const claim = uniqueName(CLAIM_PREFIX);
      renameSync(join(lockDir, owner), join(lockDir, claim));
      claims.push(claim);
    }
    for (const claim of claims) unlinkSync(join(lockDir, claim));
    rmdirSync(lockDir);
  } catch {
  }
}
function acquireOwnedFileLock(lockDir, options = {}) {
  const timeoutMs = options.timeoutMs ?? 15e3;
  const staleMs = options.staleMs ?? 1e4;
  const retryMs = options.retryMs ?? 20;
  const now = options.now ?? Date.now;
  const sleep = options.sleep ?? sleepSync;
  const deadline = now() + timeoutMs;
  for (let parentMade = false; ; parentMade = true) {
    const taken = tryTakeOwned(lockDir);
    if (taken) return taken;
    if (!parentMade) {
      try {
        mkdirSync(dirname(lockDir), { recursive: true });
      } catch {
      }
    }
    reclaimIfStale(lockDir, staleMs, now);
    const retaken = tryTakeOwned(lockDir);
    if (retaken) return retaken;
    if (now() >= deadline) throw new FileLockTimeoutError(lockDir, timeoutMs);
    sleep(retryMs);
  }
}
function withOwnedFileLockSync(lockDir, fn, options = {}) {
  const lock = acquireOwnedFileLock(lockDir, options);
  try {
    return fn(lock);
  } finally {
    lock.release();
  }
}

export {
  FileLockTimeoutError,
  withFileLockSync,
  FileLockLostError,
  processIsGone,
  acquireOwnedFileLock,
  withOwnedFileLockSync
};
