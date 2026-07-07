/**
 * AnythingLLM Developer API client.
 * Wraps the /v1/... endpoints with API key authentication.
 */

const BASE_URL = process.env.ANYTHINGLLM_BASE_URL || "http://localhost:3001";
const API_KEY = process.env.ANYTHINGLLM_API_KEY || "";
const API_PREFIX = process.env.ANYTHINGLLM_API_PREFIX || "/api";

/**
 * Generic HTTP request helper for AnythingLLM API.
 */
async function apiRequest(path, { method = "GET", body = null } = {}) {
  const url = `${BASE_URL.replace(/\/+$/, "")}${API_PREFIX}${path}`;
  const headers = {
    Authorization: `Bearer ${API_KEY}`,
    "Content-Type": "application/json",
    Accept: "application/json",
  };

  const options = { method, headers };
  if (body) options.body = JSON.stringify(body);

  const response = await fetch(url, options);

  if (!response.ok) {
    const text = await response.text().catch(() => "");
    throw new Error(
      `AnythingLLM API error ${response.status}: ${text || response.statusText}`
    );
  }

  return response.json();
}

/**
 * Send a chat message to a workspace (synchronous).
 * @param {object} params
 * @param {string} params.workspace - Workspace slug
 * @param {string} params.message - User message
 * @param {"chat"|"query"|"automatic"} [params.mode] - Chat mode
 * @param {string} [params.sessionId] - Session ID for chat partitioning
 * @param {boolean} [params.reset] - Reset chat history before this message
 */
export async function chat({ workspace, message, mode, sessionId, reset }) {
  return apiRequest(`/v1/workspace/${encodeURIComponent(workspace)}/chat`, {
    method: "POST",
    body: {
      message,
      ...(mode && { mode }),
      ...(sessionId && { sessionId }),
      ...(reset !== undefined && { reset }),
    },
  });
}

/**
 * Perform a raw vector similarity search in a workspace.
 * @param {object} params
 * @param {string} params.workspace - Workspace slug
 * @param {string} params.query - Search query
 * @param {number} [params.topN] - Number of results
 * @param {number} [params.scoreThreshold] - Minimum similarity score (0-1)
 */
export async function vectorSearch({
  workspace,
  query,
  topN,
  scoreThreshold,
}) {
  return apiRequest(
    `/v1/workspace/${encodeURIComponent(workspace)}/vector-search`,
    {
      method: "POST",
      body: {
        query,
        ...(topN !== undefined && { topN }),
        ...(scoreThreshold !== undefined && { scoreThreshold }),
      },
    }
  );
}

/**
 * List all workspaces.
 */
export async function listWorkspaces() {
  return apiRequest("/v1/workspaces");
}

/**
 * Get a single workspace by slug (includes documents and threads).
 * @param {string} slug - Workspace slug
 */
export async function getWorkspace(slug) {
  return apiRequest(`/v1/workspace/${encodeURIComponent(slug)}`);
}

/**
 * List documents in a workspace.
 * Uses the workspace detail endpoint which includes documents.
 * @param {string} slug - Workspace slug
 */
export async function listDocuments(slug) {
  const data = await getWorkspace(slug);
  const workspace = data?.workspace?.[0] || data?.workspace;
  return {
    documents: workspace?.documents || [],
    workspace: workspace?.name || slug,
  };
}

/**
 * Reset chat history for a workspace session.
 * Sends a reset=true request with no message.
 * @param {object} params
 * @param {string} params.workspace - Workspace slug
 * @param {string} [params.sessionId] - Session ID to reset
 */
export async function resetChat({ workspace, sessionId }) {
  return apiRequest(`/v1/workspace/${encodeURIComponent(workspace)}/chat`, {
    method: "POST",
    body: {
      reset: true,
      ...(sessionId && { sessionId }),
    },
  });
}
