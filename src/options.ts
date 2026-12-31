import { z } from "zod";

import { DEFAULT_MODEL_CACHE_TTL_MS } from "./cache.js";
import type { ResolvedOptions } from "./catalog.js";
import { DEFAULT_FREE_SIGNALS, FREE_SIGNALS } from "./shared/free-signals.js";
import { isHttpUrl } from "./shared/models-map.js";

const apiFormatSchema = z
  .object({
    allowAnthropic: z.boolean().optional(),
    anthropicModels: z.array(z.string()).optional(),
    // Deprecated v1 prefix list. Accepted (warn at resolve time) so copied
    // v1 configs keep routing; prefer anthropicModels (full IDs).
    anthropicPrefixes: z.array(z.string()).optional(),
  })
  .strict();

const timeoutsSchema = z
  .object({
    models: z.number().positive().optional(),
    combos: z.number().positive().optional(),
    autoCombos: z.number().positive().optional(),
    enrichment: z.number().positive().optional(),
  })
  .strict();

/**
 * Web integration options. Search and fetch are separate switches on purpose:
 * search only adds a provider, while fetch replaces OpenCode's built-in
 * `webfetch` for every caller, so opting into one must not opt into the other.
 */
const webSchema = z
  .object({
    timeoutMs: z.number().positive().default(30000),
    search: z
      .object({
        enabled: z.boolean().default(false),
        maxResults: z.number().int().min(1).max(100).default(5),
        // Optional combo name (e.g. "search") sent as the request `model`,
        // routing through the combo engine instead of auto-select.
        combo: z.string().trim().min(1).optional(),
        // Optional single search provider id (e.g. "brave-search") sent as the
        // request `provider`. Overrides `combo` when both are set, since the
        // two are mutually exclusive on /v1/search.
        provider: z.string().trim().min(1).optional(),
      })
      .strict()
      .optional(),
    fetch: z
      .object({
        enabled: z.boolean().default(false),
        fallbackToNative: z.boolean().default(true),
        includeMetadata: z.boolean().default(true),
      })
      .strict()
      .optional(),
  })
  .strict();

const pluginOptionsSchema = z
  .object({
    // Reaches a filesystem path (the on-disk catalog snapshot) and the
    // catalog keys, so it is bounded here rather than escaped at each use.
    providerId: z
      .string()
      .regex(/^[A-Za-z0-9._-]+$/, "providerId may only contain letters, digits, '.', '_' and '-'")
      .refine((v) => v !== "." && v !== "..", "providerId cannot be a path segment")
      .default("omniroute"),
    baseURL: z
      .string()
      .trim()
      .refine(isHttpUrl, "baseURL must be an http(s) URL, for example http://localhost:20128"),
    apiKey: z.string().optional(),
    displayName: z.string().optional(),
    timeoutMs: z.number().positive().default(10000),
    timeouts: timeoutsSchema.optional(),
    logLevel: z.enum(["error", "warn", "info", "debug"]).optional(),
    startupDebug: z.boolean().optional(),
    modelCacheTtlMs: z.number().positive().optional(),
    visibleModels: z.array(z.string()).optional(),
    hiddenModels: z.array(z.string()).optional(),
    providersAllow: z.array(z.string()).optional(),
    usableOnly: z.boolean().default(true),
    // Hide every combo when false: no /api/combos request and no combo
    // rows from /v1/models; models are unchanged.
    combos: z.boolean().default(true),
    // Combo source: "api" (default) folds /api/combos over each combo's
    // members, so a combo publishes only when every member passes the
    // filters. "models" skips that request and publishes the combo rows
    // /v1/models serves; any member-level filter keeps the "api" source.
    combosSource: z.enum(["api", "models"]).default("api"),
    freeOnly: z.boolean().default(false),
    // Extra signals that admit a model under `freeOnly` besides the declared
    // free-tier catalog. Opt-in: the default keeps the declared-only rule.
    freeSignals: z.array(z.enum(FREE_SIGNALS)).default([...DEFAULT_FREE_SIGNALS]),
    // Provider prefixes whose models count as free under the
    // `provider-named` signal (prefixes ending in `-free` always do).
    freeProviders: z.array(z.string()).optional(),
    toolsOnly: z.boolean().default(false),
    visionOnly: z.boolean().default(false),
    // Per-provider showcase size: how many models each provider keeps in
    // the default view. Absent means the catalog default below.
    showcasePerOwner: z.number().positive().optional(),
    freshPerOwner: z.number().positive().optional(),
    // Freshness window in days: entries dated within it publish via the
    // fresh branch. Absent means the catalog default below.
    freshWindowDays: z.number().positive().optional(),
    // Restore statically dropped entries named by 30-day usage analytics.
    // On by default; needs a management token.
    usageMemory: z.boolean().optional(),
    // v1 parity: enrichment overlay on by default (names + pricing).
    enrichment: z.boolean().default(true),
    // v1 parity: strip the JSON-Schema keywords Gemini rejects from tool
    // declarations bound for a Gemini model. On by default — leaving them in
    // fails the whole request with 400 INVALID_ARGUMENT.
    geminiSanitization: z.boolean().default(true),
    // v1 parity: prefix a model's display name with the upstream provider it
    // routes to, so the same model sold through two connections is
    // distinguishable in the picker.
    providerTag: z.boolean().default(true),
    // Deprecated and without effect: it marked AI SDK options, and OpenCode runs
    // these models natively. Still accepted so existing configs keep loading.
    telemetry: z.boolean().default(false),
    apiFormat: apiFormatSchema.optional(),
    // Optional OmniRoute-backed web tools. Both off unless asked for.
    web: webSchema.optional(),
  })
  .strict();

export type PluginOptions = z.infer<typeof pluginOptionsSchema>;

/** Per-endpoint timeout defaults (v1 parity). `timeoutMs` is the global fallback. */
export const DEFAULT_TIMEOUT_MS = 10_000 as const;

export interface EndpointTimeouts {
  models: number;
  combos: number;
  enrichment: number;
}

export function resolveTimeouts(
  opts: Pick<PluginOptions, "timeoutMs" | "timeouts">
): EndpointTimeouts {
  const fallback =
    typeof opts.timeoutMs === "number" && opts.timeoutMs > 0 ? opts.timeoutMs : DEFAULT_TIMEOUT_MS;
  return {
    models: opts.timeouts?.models ?? fallback,
    combos: opts.timeouts?.combos ?? fallback,
    enrichment: opts.timeouts?.enrichment ?? fallback,
  };
}

/**
 * Parse the plugin block of `opencode.json`.
 *
 * A rejected option aborts the whole plugin, and the host reports that as a
 * bare load failure with the validator's raw dump attached — which is how a
 * single mistyped key turns into a wall of JSON and an empty model picker. The
 * schema is strict on purpose (a silently ignored option is worse), so the
 * least we owe the user is a first line naming what to fix.
 */
export function parsePluginOptions(raw: unknown): PluginOptions {
  const result = pluginOptionsSchema.safeParse(raw);
  if (result.success) return result.data;
  const problems = result.error.issues.map((issue) => {
    const at = issue.path.length > 0 ? issue.path.join(".") : "(root)";
    const unknown = issue.code === "unrecognized_keys" ? issue.keys.join(", ") : undefined;
    return unknown !== undefined ? `unknown option "${unknown}"` : `${at}: ${issue.message}`;
  });
  throw new Error(`[omniroute-v2] invalid plugin options — ${problems.join("; ")}`);
}

/** Fully resolved web settings; every field is present. */
export interface ResolvedWebOptions {
  timeoutMs: number;
  search: { enabled: boolean; maxResults: number; combo?: string; provider?: string };
  fetch: { enabled: boolean; fallbackToNative: boolean; includeMetadata: boolean };
}

/**
 * Defaults for the web tools: both features off, a 30s ceiling, five results.
 * Enabling either one is an explicit opt-in and the only global setting the
 * plugin changes (the websearch provider selection).
 */
export function resolveWebOptions(
  web: PluginOptions["web"] | undefined
): ResolvedWebOptions {
  return {
    timeoutMs: web?.timeoutMs ?? 30_000,
    search: {
      enabled: web?.search?.enabled ?? false,
      maxResults: web?.search?.maxResults ?? 5,
      ...(web?.search?.combo !== undefined ? { combo: web.search.combo } : {}),
      ...(web?.search?.provider !== undefined ? { provider: web.search.provider } : {}),
    },
    fetch: {
      enabled: web?.fetch?.enabled ?? false,
      fallbackToNative: web?.fetch?.fallbackToNative ?? true,
      includeMetadata: web?.fetch?.includeMetadata ?? true,
    },
  };
}

/**
 * Map parsed options to the catalog's runtime shape. Lives here (not
 * index.ts) so tests reach it without importing the plugin entrypoint, whose
 * `@opencode/plugin` runtime import is a devDependency absent from the
 * caller's tree — importing index.ts fails at module load there.
 */
export function toResolvedOptions(parsed: PluginOptions): ResolvedOptions {
  return {
    providerId: parsed.providerId,
    baseURL: parsed.baseURL,
    apiKey: parsed.apiKey ?? process.env.OMNIROUTE_API_KEY ?? "",
    timeoutMs: parsed.timeoutMs,
    timeouts: parsed.timeouts,
    logLevel: parsed.logLevel,
    startupDebug: parsed.startupDebug,
    providerTag: parsed.providerTag,
    modelCacheTtlMs:
      typeof parsed.modelCacheTtlMs === "number" && parsed.modelCacheTtlMs > 0
        ? parsed.modelCacheTtlMs
        : DEFAULT_MODEL_CACHE_TTL_MS,
    displayName: parsed.displayName,
    apiFormat: parsed.apiFormat,
    // The plugin publishes the whole served catalog by default. Upstream's
    // showcase view caps each provider at ten models, which silently hid
    // models a user had already selected (the picker then called them
    // "unavailable"). `visibleModels: ["*"]` is that full view, so an absent
    // list maps to it; anything narrower is an explicit choice.
    visibleModels: parsed.visibleModels ?? ["*"],
    hiddenModels: parsed.hiddenModels,
    providersAllow: parsed.providersAllow,
    usableOnly: parsed.usableOnly,
    combos: parsed.combos ?? true,
    combosSource: parsed.combosSource,
    freeOnly: parsed.freeOnly,
    freeSignals: parsed.freeSignals,
    freeProviders: parsed.freeProviders,
    toolsOnly: parsed.toolsOnly,
    visionOnly: parsed.visionOnly,
    showcasePerOwner: parsed.showcasePerOwner,
    freshPerOwner: parsed.freshPerOwner,
    freshWindowDays: parsed.freshWindowDays,
    usageMemory: parsed.usageMemory,
    enrichment: parsed.enrichment,
    web: resolveWebOptions(parsed.web),
  };
}

/**
 * The host reads the plugin id from the module, before any option is known, so
 * it cannot carry the configured provider id. Publishing two gateways from one
 * install is a `providerId` matter — that one does reach the catalog.
 */
export const PLUGIN_ID = "opencode-omniroute";

export function providerIdFor(providerId: string): string {
  return providerId;
}

export function integrationIdFor(providerId: string): string {
  return providerId;
}
