import { describe, it, expect } from "vitest";
import { TaskAnalyzer } from "../src/modules/TaskAnalyzer.js";

describe("TaskAnalyzer", () => {
  const analyzer = new TaskAnalyzer();

  it("classifies a debugging request and requests coding capability", () => {
    const analysis = analyzer.analyze({ id: "t1", text: "Can you help me debug why this function throws a stack trace?" });
    expect(analysis.category).toBe("debugging");
    expect(analysis.needsCoding).toBe(true);
    expect(analysis.reasoningDepth).toBe("standard");
  });

  it("classifies a security task as deep reasoning with coding + no auto internet requirement by default", () => {
    const analysis = analyzer.analyze({ id: "t2", text: "Review this codebase for security vulnerabilities before we ship." });
    expect(analysis.category).toBe("security");
    expect(analysis.reasoningDepth).toBe("deep");
    expect(analysis.needsCoding).toBe(true);
  });

  it("flags research tasks as needing internet and citations", () => {
    const analysis = analyzer.analyze({ id: "t3", text: "Research the latest studies on sleep and memory consolidation." });
    expect(analysis.category).toBe("research");
    expect(analysis.needsInternet).toBe(true);
    expect(analysis.needsCitations).toBe(true);
  });

  it("detects checkable claims from statistics even outside research categories", () => {
    const analysis = analyzer.analyze({ id: "t4", text: "Write a summary noting that 42% of users churned in 2023." });
    expect(analysis.containsCheckableClaims).toBe(true);
  });

  it("falls back to general with standard reasoning when nothing matches", () => {
    const analysis = analyzer.analyze({ id: "t5", text: "asdkj qweqwe zzz" });
    expect(analysis.category).toBe("general");
  });

  it("flags scheduling as shallow reasoning for short inputs", () => {
    const analysis = analyzer.analyze({ id: "t6", text: "Schedule a meeting for tomorrow at 3pm." });
    expect(analysis.category).toBe("scheduling");
    expect(analysis.reasoningDepth).toBe("shallow");
  });
});
