import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { buildProviderPayload, collectCatalog, type ResolvedOptions } from "../src/catalog.js";
import type { OmniRouteRawCombo, OmniRouteRawModelEntry } from "../src/shared/index.js";

const opts: ResolvedOptions = {
  providerId: "omniroute",
  baseURL: "https://gw.example.com",
  apiKey: "k",
  timeoutMs: 1000,
  modelCacheTtlMs: 300000,
  usableOnly: false,
  usageMemory: false,
};

const model = (id: string, tiers?: string[]): OmniRouteRawModelEntry => ({
  id,
  capabilities: { reasoning: true, tool_calling: true, ...(tiers ? { effort_tiers: tiers } : {}) },
});

async function publish(
  combos: OmniRouteRawCombo[],
  models: OmniRouteRawModelEntry[],
  extra: Partial<ResolvedOptions> = {}
) {
  const resolved = { ...opts, ...extra };
  const collected = await collectCatalog(resolved, {
    models: async () => models,
    combos: async () => combos,
    providers: async () => [],
    enrichment: async () => new Map(),
  });
  return new Map(
    buildProviderPayload(collected, resolved).models.map((m) => [
      String(m.id),
      { name: m.name, variants: m.variants.map((v) => String(v.id)) },
    ])
  );
}

const steps = (...ids: string[]) => ids.map((id) => ({ kind: "model" as const, model: id }));

describe("inactive combos", () => {
  it("are not published, because the gateway answers them with 400", async () => {
    const published = await publish(
      [
        { id: "1", name: "off", isActive: false, models: steps("a/one") },
        { id: "2", name: "on", isActive: true, models: steps("a/one") },
        { id: "3", name: "old-gateway", models: steps("a/one") },
      ],
      [model("a/one")]
    );
    assert.deepEqual([...published.keys()].sort(), ["a/one", "old-gateway", "on"]);
  });
});

describe("combo display names", () => {
  it("use the operator's displayName and keep the routing id", async () => {
    const published = await publish(
      [{ id: "1", name: "daily-driver", displayName: "  My Daily Driver ", models: steps("a/one") }],
      [model("a/one")]
    );
    assert.equal(published.get("daily-driver")?.name, "My Daily Driver");
  });

  it("fall back to the combo name when displayName is blank", async () => {
    const published = await publish(
      [{ id: "1", name: "daily-driver", displayName: " ", models: steps("a/one") }],
      [model("a/one")]
    );
    assert.equal(published.get("daily-driver")?.name, "Daily Driver");
  });

  it("read display_name from /v1/models when that is the combo source", async () => {
    const published = await publish(
      [],
      [{ id: "daily-driver", owned_by: "combo", display_name: "My Daily Driver" }],
      { combosSource: "models" }
    );
    assert.equal(published.get("daily-driver")?.name, "My Daily Driver");
  });
});

describe("combo effort variants", () => {
  const models = [
    model("a/one", ["low", "medium", "high"]),
    { id: "a/two", effort_tiers: ["high", "low", "max"], capabilities: { reasoning: true } },
    model("a/undeclared"),
  ];

  it("offer only the tiers every member declares", async () => {
    const published = await publish([{ id: "1", name: "c", models: steps("a/one", "a/two") }], models);
    assert.deepEqual(published.get("c")?.variants, ["low", "high"]);
  });

  it("offer none when a member declares no tiers or is not served", async () => {
    const published = await publish(
      [
        { id: "1", name: "undeclared", models: steps("a/one", "a/undeclared") },
        { id: "2", name: "missing", models: steps("a/one", "a/gone") },
      ],
      models
    );
    assert.deepEqual(published.get("undeclared")?.variants, []);
    assert.deepEqual(published.get("missing")?.variants, []);
  });

  it("carry through nested combos", async () => {
    const published = await publish(
      [
        { id: "1", name: "inner", models: steps("a/one", "a/two") },
        {
          id: "2",
          name: "outer",
          models: [{ kind: "combo-ref", comboName: "inner" }, ...steps("a/one")],
        },
      ],
      models
    );
    assert.deepEqual(published.get("outer")?.variants, ["low", "high"]);
  });
});
