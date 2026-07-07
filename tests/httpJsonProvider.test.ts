import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { HttpJsonProvider } from "../src/providers/adapters/HttpJsonProvider.js";

describe("HttpJsonProvider", () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
    delete process.env.TEST_PROVIDER_KEY;
  });

  it("posts the request as JSON and maps a successful response to a ProviderResult", async () => {
    const fetchMock = vi.fn(async (_url: string, init: RequestInit) => {
      const body = JSON.parse(init.body as string);
      expect(body.capability).toBe("writing.general");
      expect(body.instructions).toBe("do the thing");
      return new Response(JSON.stringify({ output: "hello", confidence: 0.8 }), { status: 200 });
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const provider = new HttpJsonProvider({
      id: "http-a",
      vendorFamily: "family-z",
      capabilities: ["writing.general"],
      costProfile: { relativeCost: 1, relativeLatency: 1 },
      url: "https://example.com/generate"
    });

    const result = await provider.invoke({ task: { id: "t1", text: "hi" }, capability: "writing.general", instructions: "do the thing" });
    expect(result.output).toBe("hello");
    expect(result.selfReportedConfidence).toBe(0.8);
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it("attaches a bearer token from the configured env var when present", async () => {
    process.env.TEST_PROVIDER_KEY = "secret-123";
    let capturedAuth: string | undefined;
    globalThis.fetch = (async (_url: string, init: RequestInit) => {
      capturedAuth = (init.headers as Record<string, string>).authorization;
      return new Response(JSON.stringify({ output: "ok" }), { status: 200 });
    }) as unknown as typeof fetch;

    const provider = new HttpJsonProvider({
      id: "http-b",
      vendorFamily: "family-z",
      capabilities: ["writing.general"],
      costProfile: { relativeCost: 1, relativeLatency: 1 },
      url: "https://example.com/generate",
      apiKeyEnvVar: "TEST_PROVIDER_KEY"
    });

    await provider.invoke({ task: { id: "t1", text: "hi" }, capability: "writing.general", instructions: "x" });
    expect(capturedAuth).toBe("Bearer secret-123");
  });

  it("throws with the status code when the response is not ok", async () => {
    globalThis.fetch = (async () => new Response("nope", { status: 500, statusText: "Internal Server Error" })) as unknown as typeof fetch;

    const provider = new HttpJsonProvider({
      id: "http-c",
      vendorFamily: "family-z",
      capabilities: ["writing.general"],
      costProfile: { relativeCost: 1, relativeLatency: 1 },
      url: "https://example.com/generate"
    });

    await expect(provider.invoke({ task: { id: "t1", text: "hi" }, capability: "writing.general", instructions: "x" })).rejects.toThrow(/500/);
  });
});
