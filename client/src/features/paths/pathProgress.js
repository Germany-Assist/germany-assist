import { useCallback, useEffect, useRef, useState } from "react";
import { summarizePathProgress } from "./gamification.js";
import {
  getProgress as fetchProgress,
  saveProgress as pushProgress,
} from "../../api/pathProgressApi.js";

const STORAGE_PREFIX = "ga:path:v1";
const PENDING_PATH_KEY = "ga:pending-path:v1";
const PENDING_SYNC_KEY = "ga:path:pending-sync:v1";
const MAX_PENDING_SYNCS = 50;
const GUEST_IDS = new Set(["guest", "anonymous", "anon", "null", "undefined"]);

export const progressKey = (pathId, userId) =>
  `${STORAGE_PREFIX}:${userId || "guest"}:${pathId}`;

export const createEmptyProgress = () => ({
  completed: {},
  startedAt: null,
  updatedAt: null,
});

const getStorage = () => {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
};

const hasOwn = (object, key) =>
  Object.prototype.hasOwnProperty.call(object, key);

const isRealUserId = (userId) => {
  if (userId === null || userId === undefined) return false;
  if (typeof userId === "number") return Number.isInteger(userId) && userId > 0;
  const value = String(userId).trim().toLowerCase();
  if (!value) return false;
  return !GUEST_IDS.has(value);
};

const normalizeProgress = (value) => {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return { ...createEmptyProgress(), completedAt: null };
  }
  return {
    completed:
      value.completed &&
      typeof value.completed === "object" &&
      !Array.isArray(value.completed)
        ? value.completed
        : {},
    startedAt: value.startedAt || null,
    updatedAt: value.updatedAt || null,
    completedAt: value.completedAt || null,
  };
};

/**
 * Adds a derived completedAt marker (all path steps present) so the server can
 * aggregate completions without knowing the path definitions.
 */
const applyCompletion = (path, progress) => {
  const normalized = normalizeProgress(progress);
  const steps = Array.isArray(path?.steps) ? path.steps : [];
  const complete =
    steps.length > 0 &&
    steps.every((step) => Boolean(normalized.completed[step.id]));

  const completedAt = complete
    ? normalized.completedAt || normalized.updatedAt || new Date().toISOString()
    : null;

  if (!path || !Array.isArray(path.steps) || path.steps.length === 0) {
    return { ...normalized, completedAt };
  }

  // Publish the derived progress alongside the completions. Analytics stores
  // these columns, and the sync payload is built from this object, so they must
  // travel with every write rather than only existing in the render summary.
  const summary = summarizePathProgress(path, normalized);

  return {
    ...normalized,
    completedAt,
    xp: summary.xp,
    level: summary.level.key,
    profession: path.profession?.id || null,
    goal: path.goal?.id || null,
    nationality: path.country?.code || null,
  };
};

export const readProgress = (pathId, userId) => {
  const storage = getStorage();
  if (!storage) return createEmptyProgress();
  try {
    const raw = storage.getItem(progressKey(pathId, userId));
    if (!raw) return createEmptyProgress();
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return createEmptyProgress();
    return {
      completed:
        parsed.completed && typeof parsed.completed === "object"
          ? parsed.completed
          : {},
      startedAt: parsed.startedAt || null,
      updatedAt: parsed.updatedAt || null,
    };
  } catch {
    return createEmptyProgress();
  }
};

const writeCache = (pathId, userId, progress) => {
  const storage = getStorage();
  if (!storage) return false;
  try {
    storage.setItem(progressKey(pathId, userId), JSON.stringify(progress));
    return true;
  } catch {
    return false;
  }
};

export const writeProgress = (pathId, userId, progress) => {
  // Keep the synchronous local cache write first; the network is best-effort.
  const stored = writeCache(pathId, userId, progress);
  if (stored && isRealUserId(userId)) {
    void syncProgress(pathId, userId, progress);
  }
  return stored;
};

export const toggleStep = (progress, stepId, now = new Date()) => {
  const completed = { ...(progress?.completed || {}) };
  const timestamp = now instanceof Date ? now : new Date(now);
  const iso = timestamp.toISOString();

  if (completed[stepId]) {
    delete completed[stepId];
  } else {
    completed[stepId] = iso;
  }

  return {
    completed,
    startedAt: progress?.startedAt || iso,
    updatedAt: iso,
  };
};

export const resetProgress = () => createEmptyProgress();

/* ---------------------------- server sync queue --------------------------- */

const toPayload = (progress) => {
  if (!progress || typeof progress !== "object" || Array.isArray(progress)) {
    return null;
  }

  const payload = {
    completed:
      progress.completed &&
      typeof progress.completed === "object" &&
      !Array.isArray(progress.completed)
        ? progress.completed
        : {},
    updatedAt: progress.updatedAt || new Date().toISOString(),
  };

  if (hasOwn(progress, "startedAt")) {
    payload.startedAt = progress.startedAt || null;
  }
  if (hasOwn(progress, "completedAt")) {
    payload.completedAt = progress.completedAt || null;
  }
  if (progress.level) payload.level = progress.level;
  if (hasOwn(progress, "xp") && Number.isFinite(Number(progress.xp))) {
    payload.xp = Number(progress.xp);
  }
  if (progress.profession) payload.profession = progress.profession;
  if (progress.goal) payload.goal = progress.goal;
  if (progress.nationality) payload.nationality = progress.nationality;
  if (progress.countryOfResidence) {
    payload.countryOfResidence = progress.countryOfResidence;
  }

  // An empty progress object is a reset: clear the server's start/completion
  // markers as well. This path only runs after hydration in the hook, so a
  // first-ever empty read cannot wipe an existing server row.
  if (Object.keys(payload.completed).length === 0 && !payload.startedAt) {
    payload.startedAt = null;
    payload.completedAt = null;
  }

  return payload;
};

const shouldRetry = (error) => {
  const status = error?.response?.status;
  if (!status) return true; // network error, timeout, offline
  return status === 408 || status === 425 || status === 429 || status >= 500;
};

const readPendingSyncs = () => {
  const storage = getStorage();
  if (!storage) return [];
  try {
    const raw = storage.getItem(PENDING_SYNC_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item) =>
        item &&
        typeof item.pathId === "string" &&
        isRealUserId(item.userId) &&
        item.payload &&
        typeof item.payload === "object",
    );
  } catch {
    return [];
  }
};

const writePendingSyncs = (items) => {
  const storage = getStorage();
  if (!storage) return false;
  try {
    if (!items.length) {
      storage.removeItem(PENDING_SYNC_KEY);
      return true;
    }
    storage.setItem(
      PENDING_SYNC_KEY,
      JSON.stringify(items.slice(-MAX_PENDING_SYNCS)),
    );
    return true;
  } catch {
    return false;
  }
};

const enqueuePendingSync = (pathId, userId, payload) => {
  const items = readPendingSyncs().filter(
    (item) =>
      !(
        String(item.userId) === String(userId) && item.pathId === pathId
      ),
  );
  items.push({
    pathId,
    userId,
    payload,
    queuedAt: new Date().toISOString(),
  });
  writePendingSyncs(items);
};

/**
 * Fire-and-forget PUT of the local progress. Never throws and never rejects,
 * so a failed analytics sync can never break the path UI.
 */
export const syncProgress = async (pathId, userId, progress) => {
  if (typeof window === "undefined") return false;
  if (!pathId || !isRealUserId(userId)) return false;

  try {
    const payload = toPayload(progress);
    if (!payload) return false;

    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      enqueuePendingSync(pathId, userId, payload);
      return false;
    }

    await pushProgress(pathId, payload);
    return true;
  } catch (error) {
    try {
      const payload = toPayload(progress);
      if (payload && shouldRetry(error)) {
        enqueuePendingSync(pathId, userId, payload);
      }
    } catch {
      // never let the analytics queue break the path UI
    }
    return false;
  }
};

/**
 * Reads the server copy and merges it into localStorage. The server wins only
 * when its updatedAt is strictly newer; otherwise the local (offline) copy is
 * kept. Never throws and resolves with a usable progress object.
 */
export const hydrateProgress = async (pathId, userId) => {
  const local = readProgress(pathId, userId);
  if (typeof window === "undefined") return local;
  if (!pathId || !isRealUserId(userId)) return local;

  try {
    const rows = await fetchProgress();
    const list = Array.isArray(rows)
      ? rows
      : Array.isArray(rows?.items)
        ? rows.items
        : [];
    const remote = list.find((row) => row && row.pathId === pathId);
    if (!remote) return local;

    const server = normalizeProgress(remote);
    const serverTime = Date.parse(server.updatedAt);
    const localTime = Date.parse(local.updatedAt);
    const serverIsNewer =
      Number.isFinite(serverTime) &&
      (!Number.isFinite(localTime) || serverTime > localTime);

    if (!serverIsNewer) return local;

    writeCache(pathId, userId, server);
    return server;
  } catch {
    return local;
  }
};

let flushPromise = null;

/**
 * Retries queued syncs. Safe to call repeatedly (concurrent calls share the
 * same promise) and safe when offline or when there is nothing queued.
 */
export const flushPendingSync = () => {
  if (flushPromise) return flushPromise;

  flushPromise = (async () => {
    if (typeof window === "undefined") {
      return { synced: 0, pending: 0 };
    }

    const items = readPendingSyncs();
    if (!items.length) return { synced: 0, pending: 0 };

    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      return { synced: 0, pending: items.length };
    }

    let synced = 0;
    const remaining = [];

    for (const item of items) {
      try {
        await pushProgress(item.pathId, item.payload);
        synced += 1;
      } catch (error) {
        if (shouldRetry(error)) remaining.push(item);
      }
    }

    writePendingSyncs(remaining);
    return { synced, pending: remaining.length };
  })().finally(() => {
    flushPromise = null;
  });

  return flushPromise;
};

if (
  typeof window !== "undefined" &&
  typeof window.addEventListener === "function" &&
  !window.__gaPathProgressOnlineBound
) {
  window.__gaPathProgressOnlineBound = true;
  window.addEventListener("online", () => {
    void flushPendingSync();
  });
}

/* ---------- signup hand-off ---------- */

export const writePendingPath = (selection) => {
  const storage = getStorage();
  if (!storage) return false;
  try {
    storage.setItem(PENDING_PATH_KEY, JSON.stringify(selection));
    return true;
  } catch {
    return false;
  }
};

export const readPendingPath = () => {
  const storage = getStorage();
  if (!storage) return null;
  try {
    const raw = storage.getItem(PENDING_PATH_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.profession || !parsed?.country) return null;
    return parsed;
  } catch {
    return null;
  }
};

export const clearPendingPath = () => {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.removeItem(PENDING_PATH_KEY);
  } catch {
    // ignore storage failures
  }
};

/* ---------- hook ---------- */

export const usePathProgress = (path, userId) => {
  const pathId = path?.id;
  const pathRef = useRef(path);
  pathRef.current = path;

  const [progress, setProgress] = useState(() =>
    applyCompletion(path, readProgress(pathId, userId)),
  );
  const [hydrated, setHydrated] = useState(false);
  // A toggle that happens while the GET is in flight must win over the
  // hydrated snapshot; the local updatedAt is already newer by then.
  const dirtyRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    dirtyRef.current = false;
    setHydrated(false);

    hydrateProgress(pathId, userId).then(
      (value) => {
        if (cancelled) return;
        if (!dirtyRef.current) {
          setProgress(applyCompletion(pathRef.current, value));
        }
        setHydrated(true);
      },
      () => {
        if (!cancelled) setHydrated(true);
      },
    );

    return () => {
      cancelled = true;
    };
  }, [pathId, userId]);

  useEffect(() => {
    // Always update the local cache; only push to the server after hydration
    // has resolved so an empty first mount cannot overwrite server progress.
    if (hydrated) {
      writeProgress(pathId, userId, progress);
    } else {
      writeCache(pathId, userId, progress);
    }
  }, [hydrated, pathId, userId, progress]);

  const toggle = useCallback(
    (stepId) => {
      dirtyRef.current = true;
      setProgress((current) =>
        applyCompletion(pathRef.current, toggleStep(current, stepId)),
      );
    },
    [],
  );

  const reset = useCallback(() => {
    dirtyRef.current = true;
    setProgress(applyCompletion(pathRef.current, resetProgress()));
  }, []);

  return {
    progress,
    summary: summarizePathProgress(path, progress),
    toggle,
    reset,
  };
};
