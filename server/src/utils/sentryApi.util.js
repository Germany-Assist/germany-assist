const DEFAULT_SENTRY_API_BASE_URL = "https://sentry.io/api/0";
const DEFAULT_TIMEOUT_MS = 10_000;

const ALLOWED_QUERY_KEYS = new Set([
  "cursor",
  "end",
  "environment",
  "full",
  "per_page",
  "project",
  "query",
  "sample",
  "start",
  "statsPeriod",
  "statsPeriodEnd",
  "statsPeriodStart",
]);

export class SentryApiError extends Error {
  constructor(message, { status = 0, path = "", requestId = "" } = {}) {
    super(message);
    this.name = "SentryApiError";
    this.status = status;
    this.path = path;
    this.requestId = requestId;
  }
}

function normalizeBaseUrl(value) {
  const raw = String(value || DEFAULT_SENTRY_API_BASE_URL).trim();
  let url;
  try {
    url = new URL(raw);
  } catch {
    throw new SentryApiError("Sentry API base URL is invalid");
  }

  const isLocal = ["localhost", "127.0.0.1", "::1", "[::1]"].includes(url.hostname);
  if (url.protocol !== "https:" && !(url.protocol === "http:" && isLocal)) {
    throw new SentryApiError("Sentry API base URL must use HTTPS");
  }
  if (url.username || url.password || url.search || url.hash) {
    throw new SentryApiError(
      "Sentry API base URL must not contain credentials, a query, or a fragment",
    );
  }

  return raw.replace(/\/+$/, "");
}

function normalizeOrgSlug(value, { required = false } = {}) {
  const slug = String(value ?? "").trim();
  if (!slug) {
    if (required) {
      throw new SentryApiError(
        "Sentry organization slug is missing; set SENTRY_ORG_SLUG in server/dev.env",
      );
    }
    return "";
  }
  if (/\s|[/?#\\]/.test(slug)) {
    throw new SentryApiError("Sentry organization slug is invalid");
  }
  return slug;
}

function normalizeIdentifier(value, label) {
  const identifier = String(value ?? "").trim();
  if (!identifier || /\s|[/?#\\]/.test(identifier)) {
    throw new SentryApiError(`Sentry ${label} is invalid`);
  }
  return identifier;
}

function normalizePath(value) {
  const path = String(value || "");
  const hasTraversal = path
    .split("/")
    .some((segment) => segment === "." || segment === "..");
  if (
    !path.startsWith("/") ||
    path.startsWith("//") ||
    /[\\\u0000-\u001f?#]/.test(path) ||
    hasTraversal
  ) {
    throw new SentryApiError("Sentry API path is invalid");
  }
  return path;
}

function normalizeTimeout(value) {
  const timeout = Number(value);
  if (!Number.isInteger(timeout) || timeout < 1 || timeout > 60_000) {
    throw new SentryApiError(
      "Sentry API timeout must be an integer between 1 and 60000 milliseconds",
    );
  }
  return timeout;
}

function appendQuery(url, query) {
  for (const [key, value] of Object.entries(query || {})) {
    if (!ALLOWED_QUERY_KEYS.has(key)) {
      throw new SentryApiError("Sentry API query parameter is not allowlisted");
    }
    const values = Array.isArray(value) ? value : [value];
    for (const entry of values) {
      if (entry === undefined || entry === null || entry === "") continue;
      if (!["string", "number", "boolean"].includes(typeof entry)) {
        throw new SentryApiError("Sentry API query values must be scalar");
      }
      url.searchParams.append(key, String(entry));
    }
  }
}

function getHeader(headers, name) {
  if (!headers || typeof headers.get !== "function") return "";
  return headers.get(name) || "";
}

function safeRequestId(value) {
  const requestId = String(value || "");
  return /^[A-Za-z0-9._-]{1,128}$/.test(requestId) ? requestId : "";
}

/**
 * Minimal read-only Sentry REST client for organization/project inventory and
 * issue/release verification. Credentials live in private fields, never in
 * enumerable config objects, logs, errors, or serialized output. Write methods
 * are intentionally added only after their scopes are approved.
 */
export class SentryApiClient {
  #token;
  #baseUrl;
  #origin;
  #orgSlug;
  #fetchImpl;
  #timeoutMs;

  constructor(options = {}) {
    const {
      token = process.env.SENTRY_AUTH_TOKEN,
      baseUrl = process.env.SENTRY_API_BASE_URL || DEFAULT_SENTRY_API_BASE_URL,
      orgSlug = process.env.SENTRY_ORG_SLUG || "",
      fetchImpl = globalThis.fetch,
      timeoutMs = DEFAULT_TIMEOUT_MS,
    } = options;

    const normalizedToken = String(token ?? "").trim();
    if (!normalizedToken) {
      throw new SentryApiError(
        "Sentry API token is missing; set SENTRY_AUTH_TOKEN in server/dev.env",
      );
    }
    if (/\s/.test(normalizedToken)) {
      throw new SentryApiError("Sentry API token must not contain whitespace");
    }
    if (typeof fetchImpl !== "function") {
      throw new SentryApiError("Sentry API fetch implementation is unavailable");
    }

    this.#token = normalizedToken;
    this.#baseUrl = normalizeBaseUrl(baseUrl);
    this.#origin = new URL(this.#baseUrl).origin;
    this.#orgSlug = normalizeOrgSlug(orgSlug);
    this.#fetchImpl = fetchImpl;
    this.#timeoutMs = normalizeTimeout(timeoutMs);
    Object.freeze(this);
  }

  get orgSlug() {
    return this.#orgSlug;
  }

  toJSON() {
    return {
      baseUrl: this.#baseUrl,
      ...(this.#orgSlug ? { orgSlug: this.#orgSlug } : {}),
    };
  }

  async #request(path, query = {}) {
    const normalizedPath = normalizePath(path);
    const url = new URL(`${this.#baseUrl}${normalizedPath}`);
    if (url.origin !== this.#origin) {
      throw new SentryApiError("Sentry API path must stay on the configured origin", {
        path: normalizedPath,
      });
    }
    appendQuery(url, query);

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), this.#timeoutMs);
    try {
      const response = await this.#fetchImpl(url, {
        method: "GET",
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${this.#token}`,
        },
        signal: controller.signal,
      });
      const requestId = safeRequestId(getHeader(response?.headers, "x-request-id"));
      const status = Number(response?.status) || 0;

      if (!response?.ok) {
        try {
          const cancellation = response?.body?.cancel?.();
          if (cancellation && typeof cancellation.catch === "function") {
            cancellation.catch(() => {});
          }
        } catch {
          // Body cleanup is best-effort; the sanitized HTTP error takes priority.
        }
        throw new SentryApiError(
          `Sentry API returned HTTP ${status || "error"} for GET ${normalizedPath}`,
          { status, path: normalizedPath, requestId },
        );
      }

      try {
        return await response.json();
      } catch {
        if (controller.signal.aborted) {
          throw new SentryApiError(
            `Sentry API request timed out after ${this.#timeoutMs}ms for GET ${normalizedPath}`,
            { status, path: normalizedPath, requestId },
          );
        }
        throw new SentryApiError("Sentry API returned invalid JSON", {
          status,
          path: normalizedPath,
          requestId,
        });
      }
    } catch (error) {
      if (error instanceof SentryApiError) throw error;
      if (controller.signal.aborted) {
        throw new SentryApiError(
          `Sentry API request timed out after ${this.#timeoutMs}ms for GET ${normalizedPath}`,
          { path: normalizedPath },
        );
      }
      const code = [error?.code, error?.cause?.code].find(
        (value) =>
          typeof value === "string" && /^[A-Za-z0-9_]{1,64}$/.test(value),
      );
      throw new SentryApiError(
        `Sentry API request failed${code ? ` (${code})` : ""} for GET ${normalizedPath}`,
        { path: normalizedPath },
      );
    } finally {
      clearTimeout(timeout);
    }
  }

  #organizationPath(orgSlug) {
    const slug = normalizeOrgSlug(orgSlug ?? this.#orgSlug, { required: true });
    return `/organizations/${encodeURIComponent(slug)}`;
  }

  async listOrganizations() {
    return this.#request("/organizations/");
  }

  async getOrganization(orgSlug) {
    return this.#request(`${this.#organizationPath(orgSlug)}/`);
  }

  async listProjects(orgSlug) {
    return this.#request(`${this.#organizationPath(orgSlug)}/projects/`);
  }

  async getIssue(issueId, orgSlug) {
    const id = normalizeIdentifier(issueId, "issue id");
    return this.#request(
      `${this.#organizationPath(orgSlug)}/issues/${encodeURIComponent(id)}/`,
    );
  }

  async listIssueEvents(issueId, options = {}) {
    const id = normalizeIdentifier(issueId, "issue id");
    const query = { ...options };
    const orgSlug = query.orgSlug;
    delete query.orgSlug;
    return this.#request(
      `${this.#organizationPath(orgSlug)}/issues/${encodeURIComponent(id)}/events/`,
      query,
    );
  }

  async getRelease(version, orgSlug) {
    const release = normalizeIdentifier(version, "release version");
    return this.#request(
      `${this.#organizationPath(orgSlug)}/releases/${encodeURIComponent(release)}/`,
    );
  }
}

export async function checkSentryConnection(client) {
  if (!client || typeof client.listOrganizations !== "function") {
    throw new SentryApiError("Sentry API client is invalid");
  }

  const organizations = await client.listOrganizations();
  if (!Array.isArray(organizations)) {
    throw new SentryApiError("Sentry API returned an unexpected organizations response");
  }

  if (client.orgSlug) await client.getOrganization();
  return Object.freeze({
    organizationCount: organizations.length,
    organizationVerified: Boolean(client.orgSlug),
  });
}
