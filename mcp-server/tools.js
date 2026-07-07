/**
 * MCP Tool definitions for AnythingLLM.
 * Each tool has a Zod input schema and a handler function.
 */

import { z } from "zod";
import * as api from "./api-client.js";

/**
 * Register all AnythingLLM tools on the MCP server.
 * @param {import("@modelcontextprotocol/sdk/server/mcp.js").McpServer} server
 */
export function registerTools(server) {
  // ── anythingllm_chat ────────────────────────────────────────────────
  server.tool(
    "anythingllm_chat",
    "Send a message to an AnythingLLM workspace. Supports three modes: " +
      "'chat' (general knowledge + document context), " +
      "'query' (strictly RAG-based, only answers from ingested documents), " +
      "'automatic' (auto tool-calling if supported).",
    {
      workspace: z
        .string()
        .describe("Workspace slug (URL-safe identifier)"),
      message: z.string().describe("The message to send"),
      mode: z
        .enum(["chat", "query", "automatic"])
        .optional()
        .describe(
          "Chat mode: 'chat' = LLM + embeddings, " +
            "'query' = document-only RAG (refuses if no docs), " +
            "'automatic' = auto tool-calling. Defaults to workspace setting."
        ),
      sessionId: z
        .string()
        .optional()
        .describe(
          "Session ID to partition chat history. Different IDs = independent conversations."
        ),
      reset: z
        .boolean()
        .optional()
        .describe("If true, reset chat history before processing this message."),
    },
    async ({ workspace, message, mode, sessionId, reset }) => {
      try {
        const result = await api.chat({
          workspace,
          message,
          mode,
          sessionId,
          reset,
        });
        const parts = [];
        if (result.textResponse) parts.push(result.textResponse);
        if (result.sources?.length) {
          const sourcesText = result.sources
            .map((s) => `  - [${s.title}] ${s.chunk?.substring(0, 200) || ""}`)
            .join("\n");
          parts.push(`\nSources:\n${sourcesText}`);
        }
        if (result.error) parts.push(`\nError: ${result.error}`);
        return {
          content: [{ type: "text", text: parts.join("\n") || "No response" }],
        };
      } catch (err) {
        return {
          content: [{ type: "text", text: `Error: ${err.message}` }],
          isError: true,
        };
      }
    }
  );

  // ── anythingllm_agent ───────────────────────────────────────────────
  server.tool(
    "anythingllm_agent",
    "Invoke the AnythingLLM agent to perform tasks using available tools " +
      "(web search, document summarization, memory, file operations, etc.). " +
      "The agent can chain multiple skills to fulfill complex requests.",
    {
      workspace: z
        .string()
        .describe("Workspace slug (URL-safe identifier)"),
      message: z
        .string()
        .describe("Task description for the agent (e.g. 'summarize all documents')"),
      sessionId: z
        .string()
        .optional()
        .describe("Session ID for conversation continuity"),
    },
    async ({ workspace, message, sessionId }) => {
      try {
        // Agent invocation via automatic mode with @agent prefix
        const result = await api.chat({
          workspace,
          message,
          mode: "automatic",
          sessionId,
        });
        const parts = [];
        if (result.textResponse) parts.push(result.textResponse);
        if (result.sources?.length) {
          const sourcesText = result.sources
            .map((s) => `  - [${s.title}] ${s.chunk?.substring(0, 200) || ""}`)
            .join("\n");
          parts.push(`\nSources:\n${sourcesText}`);
        }
        if (result.error) parts.push(`\nError: ${result.error}`);
        return {
          content: [{ type: "text", text: parts.join("\n") || "No response" }],
        };
      } catch (err) {
        return {
          content: [{ type: "text", text: `Error: ${err.message}` }],
          isError: true,
        };
      }
    }
  );

  // ── anythingllm_vector_search ───────────────────────────────────────
  server.tool(
    "anythingllm_vector_search",
    "Perform a raw vector similarity search against a workspace's embedded documents. " +
      "Returns matching document chunks with relevance scores. " +
      "This is a pure RAG search without LLM processing.",
    {
      workspace: z.string().describe("Workspace slug"),
      query: z.string().describe("Search query text"),
      topN: z
        .number()
        .int()
        .min(1)
        .max(20)
        .optional()
        .describe("Number of results to return (default: 4)"),
      scoreThreshold: z
        .number()
        .min(0)
        .max(1)
        .optional()
        .describe("Minimum similarity score 0-1 (default: workspace setting)"),
    },
    async ({ workspace, query, topN, scoreThreshold }) => {
      try {
        const data = await api.vectorSearch({
          workspace,
          query,
          topN,
          scoreThreshold,
        });
        if (!data.results?.length) {
          return {
            content: [
              {
                type: "text",
                text: data.message || "No matching documents found.",
              },
            ],
          };
        }
        const text = data.results
          .map(
            (r, i) =>
              `[${i + 1}] ${r.metadata?.title || "Untitled"} (score: ${r.score?.toFixed(3) || "N/A"})\n${r.text?.substring(0, 500) || ""}`
          )
          .join("\n\n");
        return { content: [{ type: "text", text }] };
      } catch (err) {
        return {
          content: [{ type: "text", text: `Error: ${err.message}` }],
          isError: true,
        };
      }
    }
  );

  // ── anythingllm_list_workspaces ─────────────────────────────────────
  server.tool(
    "anythingllm_list_workspaces",
    "List all available AnythingLLM workspaces with their names, slugs, and settings.",
    {},
    async () => {
      try {
        const data = await api.listWorkspaces();
        if (!data.workspaces?.length) {
          return {
            content: [{ type: "text", text: "No workspaces found." }],
          };
        }
        const text = data.workspaces
          .map(
            (w) =>
              `- ${w.name} (slug: ${w.slug}, mode: ${w.chatMode || "automatic"})`
          )
          .join("\n");
        return { content: [{ type: "text", text }] };
      } catch (err) {
        return {
          content: [{ type: "text", text: `Error: ${err.message}` }],
          isError: true,
        };
      }
    }
  );

  // ── anythingllm_get_workspace ───────────────────────────────────────
  server.tool(
    "anythingllm_get_workspace",
    "Get detailed information about a workspace including its documents, threads, and configuration.",
    {
      slug: z.string().describe("Workspace slug"),
    },
    async ({ slug }) => {
      try {
        const data = await api.getWorkspace(slug);
        const ws = data?.workspace?.[0] || data?.workspace;
        if (!ws) {
          return {
            content: [
              { type: "text", text: `Workspace '${slug}' not found.` },
            ],
            isError: true,
          };
        }
        const parts = [
          `Workspace: ${ws.name}`,
          `Slug: ${ws.slug}`,
          `Chat Mode: ${ws.chatMode || "automatic"}`,
          `Temperature: ${ws.openAiTemp ?? "default"}`,
          `History Length: ${ws.openAiHistory ?? 20}`,
          `Top N: ${ws.topN ?? 4}`,
          `Similarity Threshold: ${ws.similarityThreshold ?? 0.25}`,
        ];
        if (ws.openAiPrompt)
          parts.push(`System Prompt: ${ws.openAiPrompt.substring(0, 200)}...`);
        if (ws.documents?.length)
          parts.push(`Documents: ${ws.documents.length} files`);
        if (ws.threads?.length)
          parts.push(`Threads: ${ws.threads.length}`);
        return { content: [{ type: "text", text: parts.join("\n") }] };
      } catch (err) {
        return {
          content: [{ type: "text", text: `Error: ${err.message}` }],
          isError: true,
        };
      }
    }
  );

  // ── anythingllm_list_documents ──────────────────────────────────────
  server.tool(
    "anythingllm_list_documents",
    "List all documents embedded in a workspace.",
    {
      slug: z.string().describe("Workspace slug"),
    },
    async ({ slug }) => {
      try {
        const { documents, workspace } = await api.listDocuments(slug);
        if (!documents?.length) {
          return {
            content: [
              {
                type: "text",
                text: `No documents found in workspace '${workspace}'.`,
              },
            ],
          };
        }
        const text = documents
          .map((d) => `- ${d.docpath || d.name || "Unknown"}`)
          .join("\n");
        return {
          content: [
            {
              type: "text",
              text: `Documents in '${workspace}' (${documents.length}):\n${text}`,
            },
          ],
        };
      } catch (err) {
        return {
          content: [{ type: "text", text: `Error: ${err.message}` }],
          isError: true,
        };
      }
    }
  );

  // ── anythingllm_reset_chat ──────────────────────────────────────────
  server.tool(
    "anythingllm_reset_chat",
    "Reset the chat history for a workspace session. Useful for starting a fresh conversation.",
    {
      workspace: z.string().describe("Workspace slug"),
      sessionId: z
        .string()
        .optional()
        .describe("Session ID to reset. If omitted, resets the default session."),
    },
    async ({ workspace, sessionId }) => {
      try {
        await api.resetChat({ workspace, sessionId });
        return {
          content: [
            {
              type: "text",
              text: `Chat history reset for workspace '${workspace}'${sessionId ? ` (session: ${sessionId})` : ""}.`,
            },
          ],
        };
      } catch (err) {
        return {
          content: [{ type: "text", text: `Error: ${err.message}` }],
          isError: true,
        };
      }
    }
  );
}
