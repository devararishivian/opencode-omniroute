import { describe, it } from "node:test";
import assert from "node:assert/strict";
import plugin from "../src/index.js";

/**
 * The published models use OpenCode's native provider packages, which never go
 * through `ctx.aisdk`. The session hooks are the ones that see their tools, so
 * these tests drive the callbacks the way the host does.
 */
interface SessionInput {
  model: { id: string; providerID: string };
  tools: Record<string, { description: string; input: Record<string, unknown> }>;
}
type Callback = (input: SessionInput) => void | Promise<void>;

const registration = Promise.resolve({ dispose: async () => {} });

function hostCtx(options: Record<string, unknown> = {}, session?: unknown) {
  const hooks = new Map<string, Callback>();
  const ctx: Record<string, unknown> = {
    options: { baseURL: "https://gw.example.com", providerId: "omni", apiKey: "k", ...options },
    provider: { transform: () => registration, reload: async () => {} },
    model: { transform: () => registration },
    integration: { transform: () => registration },
    session: session ?? {
      hook: (name: string, callback: Callback) => {
        hooks.set(name, callback);
        return registration;
      },
    },
  };
  return { ctx, hooks };
}

async function setup(ctx: Record<string, unknown>): Promise<string[]> {
  const { warn, log } = console;
  const warnings: string[] = [];
  console.warn = (...args: unknown[]) => void warnings.push(args.map(String).join(" "));
  console.log = () => {};
  try {
    const stop = await (plugin as unknown as { setup: (c: unknown) => Promise<() => void> }).setup(
      ctx
    );
    stop();
  } finally {
    console.warn = warn;
    console.log = log;
  }
  return warnings;
}

function request(id: string, providerID = "omni"): SessionInput {
  return {
    model: { id, providerID },
    tools: {
      edit: {
        description: "Edit a file",
        input: {
          $schema: "https://json-schema.org/draft/2020-12/schema",
          type: "object",
          additionalProperties: false,
          properties: { path: { type: "string" } },
          required: ["path"],
        },
      },
    },
  };
}

const cleaned = {
  type: "object",
  properties: { path: { type: "string" } },
  required: ["path"],
};

describe("Gemini tool schemas are cleaned in the session hooks", () => {
  for (const name of ["context", "compaction", "generate"]) {
    it(`strips the rejected keywords from a ${name} request`, async () => {
      const { ctx, hooks } = hostCtx();
      await setup(ctx);
      const input = request("google/gemini-3.8-flash");
      await hooks.get(name)?.(input);
      assert.deepEqual(input.tools["edit"], { description: "Edit a file", input: cleaned });
    });
  }

  it("leaves other models and other providers alone", async () => {
    const { ctx, hooks } = hostCtx();
    await setup(ctx);
    const context = hooks.get("context");
    assert.ok(context, "the context hook must be registered");
    for (const input of [request("cc/claude-opus-5"), request("gemini-3.8-flash", "google")]) {
      const before = structuredClone(input);
      await context(input);
      assert.deepEqual(input, before);
    }
  });

  it("registers nothing when geminiSanitization is off", async () => {
    const { ctx, hooks } = hostCtx({ geminiSanitization: false });
    await setup(ctx);
    assert.equal(hooks.size, 0);
  });

  it("still loads when the host has no session hook or refuses it", async () => {
    await setup(hostCtx({}, {}).ctx);
    const refusing = {
      hook: () => {
        throw new Error("host says no");
      },
    };
    const warnings = await setup(hostCtx({}, refusing).ctx);
    assert.ok(warnings.some((line) => line.includes("Gemini tool schemas will not be cleaned")));
  });
});

describe("the telemetry option is accepted but deprecated", () => {
  it("warns that it has no effect and touches no AI SDK hook", async () => {
    const { ctx } = hostCtx({ telemetry: true });
    const names: string[] = [];
    ctx["aisdk"] = {
      hook: (name: string) => {
        names.push(name);
        return registration;
      },
    };
    const warnings = await setup(ctx);
    assert.deepEqual(names, []);
    assert.ok(warnings.some((line) => line.includes('"telemetry" is deprecated')));
  });

  it("stays quiet when the option is not set", async () => {
    const warnings = await setup(hostCtx().ctx);
    assert.equal(
      warnings.some((line) => line.includes("telemetry")),
      false
    );
  });
});
