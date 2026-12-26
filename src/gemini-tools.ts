import { isGeminiModelId, sanitizeToolInputSchemas, type Logger } from "./shared/index.js";

/** The part of a session request this module reads and edits. */
export interface ToolRequest {
  readonly model: { readonly id: string; readonly providerID: string };
  readonly tools: Record<string, { input: object }>;
}

/** Session requests that carry tool declarations. */
export const TOOL_REQUEST_HOOKS = ["context", "compaction", "generate"] as const;

/**
 * Gemini answers `400 INVALID_ARGUMENT` for the entire request when a tool
 * declaration carries `$schema` or `additionalProperties`. OmniRoute cleans the
 * routes it translates itself, but a Gemini model behind an OpenAI-compatible
 * upstream receives the declarations as sent.
 *
 * The published models use OpenCode's native provider packages, which never run
 * the `aisdk` hooks, so the schemas are cleaned in the session request, where
 * the host lets a plugin replace them. A schema with a `$ref` is left alone:
 * stripping it would widen the schema to "accept anything".
 */
export function cleanGeminiTools(request: ToolRequest, providerId: string, log: Logger): void {
  if (request.model.providerID !== providerId) return;
  if (!isGeminiModelId(request.model.id)) return;
  let cleaned = 0;
  for (const tool of Object.values(request.tools)) {
    const [result] = sanitizeToolInputSchemas([{ inputSchema: tool.input }]) ?? [];
    if (result === undefined) continue;
    tool.input = result.inputSchema;
    cleaned += 1;
  }
  if (cleaned > 0) {
    log.debug(
      `[omniroute-v2] stripped Gemini-incompatible schema keywords from ${cleaned} tool declaration(s) for ${request.model.id}`
    );
  }
}
