import { createHash } from "node:crypto";
import type { OmniRouteRawCombo } from "./combos-map.js";
import type { OmniRouteRawModelEntry } from "./models-map.js";

/** JSON with object keys and list items in a stable order. */
function canonical(value: unknown): string {
  return JSON.stringify(value, (_key, node: unknown) => {
    if (Array.isArray(node)) return [...node].sort();
    if (node === null || typeof node !== "object") return node;
    return Object.fromEntries(Object.entries(node).sort(([a], [b]) => (a < b ? -1 : 1)));
  });
}

/** The row fields that reach the published model. */
type FingerprintModel = Pick<
  OmniRouteRawModelEntry,
  | "id"
  | "display_name"
  | "type"
  | "release_date"
  | "context_length"
  | "max_input_tokens"
  | "max_output_tokens"
  | "input_modalities"
  | "output_modalities"
  | "effort_tiers"
  | "tool_calling"
  | "capabilities"
  | "api_format"
  | "pricing"
>;

/**
 * Fingerprint the CONTENT of a catalog snapshot (not endpoint/credential
 * identity) so a refresh reloads the host only when something it publishes
 * changed: a model id, but also its limits, capabilities, effort tiers or price.
 *
 * Fields are listed rather than hashing whole rows, so a volatile field the
 * gateway may add cannot cause a reload on every refresh. Order-insensitive:
 * two snapshots with the same entries in different order hash identically.
 */
export function catalogContentFingerprint(
  models: readonly FingerprintModel[],
  combos: { id: string }[]
): string {
  const modelLines = models
    .map((m) =>
      canonical({
        id: m.id,
        display_name: m.display_name,
        type: m.type,
        release_date: m.release_date,
        context_length: m.context_length,
        max_input_tokens: m.max_input_tokens,
        max_output_tokens: m.max_output_tokens,
        input_modalities: m.input_modalities,
        output_modalities: m.output_modalities,
        effort_tiers: m.effort_tiers,
        tool_calling: m.tool_calling,
        capabilities: m.capabilities,
        api_format: m.api_format,
        pricing: m.pricing,
      })
    )
    .sort()
    .join("\n");
  const comboLines = combos
    .map((c) => c.id)
    .sort()
    .join("\n");
  return createHash("sha256").update(`${modelLines}\n${comboLines}`).digest("hex");
}

/**
 * Digest of the optional tier (combos membership, provider connections,
 * enrichment). The catalog fingerprint covers model and combo ids only, so an
 * overlay that moves — a renamed model, a provider going unusable — leaves it
 * unchanged. Reloading on every refresh instead would ask the host to rebuild
 * its catalog once per TTL window for nothing.
 */
export function optionalTierFingerprint(
  providers: {
    id?: string;
    name?: string;
    testStatus?: string;
    isActive?: boolean;
    providerDisplayName?: string;
  }[],
  enrichment:
    | Map<
        string,
        {
          name?: string;
          freeType?: string;
          providerDisplayName?: string;
          monthlyTokens?: number;
          creditTokens?: number;
          pricing?: Record<string, number | undefined>;
        }
      >
    | undefined,
  combos: readonly OmniRouteRawCombo[] = []
): string {
  const parts: string[] = [];
  // Membership matters: a combo keeping its id while losing a member is a
  // different combo to anyone picking it.
  parts.push(
    combos
      .map((c) =>
        JSON.stringify([
          c.id,
          c.name,
          c.displayName,
          c.isHidden,
          c.isActive,
          c.computed_context_length,
          (c.models ?? []).map((step) => step.comboName ?? step.model),
        ])
      )
      .sort()
      .join(",")
  );
  // A provider going quiet or getting renamed is as visible to the user as a
  // price move: its activity flag and display name belong in the digest.
  parts.push(
    providers
      .map(
        (p) =>
          (p.id ?? p.name ?? "") +
          ":" +
          (p.testStatus ?? "") +
          ":" +
          String(p.isActive ?? "") +
          ":" +
          (p.providerDisplayName ?? "")
      )
      .sort()
      .join(",")
  );
  if (enrichment !== undefined) {
    const rows: string[] = [];
    for (const [key, entry] of enrichment) {
      // Pricing is part of what the user sees, so a price move must reach
      // the picker without waiting for an id to change.
      const price = entry.pricing
        ? Object.entries(entry.pricing)
            .map(([k, v]) => k + "=" + String(v ?? ""))
            .sort()
            .join(";")
        : "";
      rows.push(
        key +
          "|" +
          (entry.name ?? "") +
          "|" +
          (entry.freeType ?? "") +
          "|" +
          (entry.providerDisplayName ?? "") +
          "|" +
          String(entry.monthlyTokens ?? "") +
          ";" +
          String(entry.creditTokens ?? "") +
          "|" +
          price
      );
    }
    rows.sort();
    parts.push(String(enrichment.size));
    parts.push(rows.join("\n"));
  }
  return createHash("sha256").update(parts.join(" ")).digest("hex");
}
