import { describe, test, expect } from "bun:test";
import {
  parse,
  decompose,
  format,
  add,
  subtract,
  compare,
  isLonger,
  isShorter,
  max,
  min,
  toSeconds,
  toMinutes,
  toHours,
  toDays,
  from,
  sleep,
  ParseError,
} from "../src/index";

// ── parse ──────────────────────────────────────────────────────────────

describe("parse", () => {
  test("parses simple units", () => {
    expect(parse("1s")).toBe(1000);
    expect(parse("1m")).toBe(60000);
    expect(parse("1h")).toBe(3600000);
    expect(parse("1d")).toBe(86400000);
    expect(parse("1w")).toBe(604800000);
    expect(parse("500ms")).toBe(500);
  });

  test("parses combined durations", () => {
    expect(parse("2h30m")).toBe(9000000);
    expect(parse("1d12h")).toBe(129600000);
    expect(parse("1h30m45s")).toBe(5445000);
  });

  test("parses with spaces", () => {
    expect(parse("2h 30m")).toBe(9000000);
    expect(parse("1 hour 30 minutes")).toBe(5400000);
  });

  test("parses long unit names", () => {
    expect(parse("2 hours")).toBe(7200000);
    expect(parse("1 day")).toBe(86400000);
    expect(parse("3 weeks")).toBe(1814400000);
    expect(parse("45 seconds")).toBe(45000);
    expect(parse("100 milliseconds")).toBe(100);
  });

  test("parses fractional values", () => {
    expect(parse("1.5s")).toBe(1500);
    expect(parse("0.5h")).toBe(1800000);
    expect(parse("2.5m")).toBe(150000);
  });

  test("passes through numbers", () => {
    expect(parse(5000)).toBe(5000);
    expect(parse(0)).toBe(0);
  });

  test("parses pure number strings", () => {
    expect(parse("5000")).toBe(5000);
  });

  test("throws on empty string", () => {
    expect(() => parse("")).toThrow(ParseError);
  });

  test("throws on invalid input", () => {
    expect(() => parse("abc")).toThrow(ParseError);
  });

  test("throws on negative number", () => {
    expect(() => parse(-1)).toThrow(ParseError);
  });

  test("throws on Infinity", () => {
    expect(() => parse(Infinity)).toThrow(ParseError);
  });
});

// ── decompose ──────────────────────────────────────────────────────────

describe("decompose", () => {
  test("decomposes zero", () => {
    const d = decompose(0);
    expect(d.weeks).toBe(0);
    expect(d.days).toBe(0);
    expect(d.hours).toBe(0);
    expect(d.minutes).toBe(0);
    expect(d.seconds).toBe(0);
    expect(d.milliseconds).toBe(0);
  });

  test("decomposes 1 day 1 hour 1 minute 1 second 1 ms", () => {
    const ms = 86400000 + 3600000 + 60000 + 1000 + 1;
    const d = decompose(ms);
    expect(d.days).toBe(1);
    expect(d.hours).toBe(1);
    expect(d.minutes).toBe(1);
    expect(d.seconds).toBe(1);
    expect(d.milliseconds).toBe(1);
  });

  test("decomposes with weeks", () => {
    const d = decompose(parse("2w3d"));
    expect(d.weeks).toBe(2);
    expect(d.days).toBe(3);
  });

  test("stores total ms", () => {
    const d = decompose(5000);
    expect(d.ms).toBe(5000);
  });
});

// ── format ─────────────────────────────────────────────────────────────

describe("format", () => {
  test("formats simple durations", () => {
    expect(format(1000)).toBe("1s");
    expect(format(60000)).toBe("1m");
    expect(format(3600000)).toBe("1h");
  });

  test("formats combined durations", () => {
    expect(format(9000000)).toBe("2h 30m");
  });

  test("formats with long names", () => {
    expect(format(3600000, { long: true })).toBe("1 hour");
    expect(format(7200000, { long: true })).toBe("2 hours");
  });

  test("formats zero", () => {
    expect(format(0)).toBe("0ms");
    expect(format(0, { long: true })).toBe("0 milliseconds");
  });

  test("formats with custom separator", () => {
    expect(format(9000000, { separator: ", " })).toBe("2h, 30m");
  });

  test("respects largest/smallest bounds", () => {
    expect(format(90061001, { smallest: "s" })).toBe("1d 1h 1m 1s");
    expect(format(90061001, { largest: "h" })).toBe("25h 1m 1s 1ms");
  });

  test("formats from string input", () => {
    expect(format("2h30m")).toBe("2h 30m");
  });
});

// ── Arithmetic ─────────────────────────────────────────────────────────

describe("arithmetic", () => {
  test("add durations", () => {
    expect(add("1h", "30m")).toBe(5400000);
    expect(add("1h", "30m", 5000)).toBe(5405000);
  });

  test("subtract durations", () => {
    expect(subtract("2h", "30m")).toBe(5400000);
    expect(subtract("1m", "2m")).toBe(0); // clamped to 0
  });
});

// ── Comparison ─────────────────────────────────────────────────────────

describe("comparison", () => {
  test("compare", () => {
    expect(compare("1h", "30m")).toBeGreaterThan(0);
    expect(compare("30m", "1h")).toBeLessThan(0);
    expect(compare("60m", "1h")).toBe(0);
  });

  test("isLonger", () => {
    expect(isLonger("2h", "1h")).toBe(true);
    expect(isLonger("30m", "1h")).toBe(false);
  });

  test("isShorter", () => {
    expect(isShorter("30m", "1h")).toBe(true);
    expect(isShorter("2h", "1h")).toBe(false);
  });

  test("max", () => {
    expect(max("1h", "30m", "2h")).toBe(parse("2h"));
  });

  test("min", () => {
    expect(min("1h", "30m", "2h")).toBe(parse("30m"));
  });
});

// ── Converters ─────────────────────────────────────────────────────────

describe("converters", () => {
  test("toSeconds", () => {
    expect(toSeconds("1m")).toBe(60);
    expect(toSeconds(5000)).toBe(5);
  });

  test("toMinutes", () => {
    expect(toMinutes("1h")).toBe(60);
    expect(toMinutes("90s")).toBe(1.5);
  });

  test("toHours", () => {
    expect(toHours("90m")).toBe(1.5);
  });

  test("toDays", () => {
    expect(toDays("48h")).toBe(2);
  });
});

// ── from ───────────────────────────────────────────────────────────────

describe("from", () => {
  test("creates duration from components", () => {
    expect(from({ hours: 2, minutes: 30 })).toBe(9000000);
    expect(from({ days: 1 })).toBe(86400000);
    expect(from({ weeks: 1, days: 2 })).toBe(777600000);
  });

  test("handles empty object", () => {
    expect(from({})).toBe(0);
  });
});

// ── sleep ──────────────────────────────────────────────────────────────

describe("sleep", () => {
  test("resolves after duration", async () => {
    const start = Date.now();
    await sleep("50ms");
    const elapsed = Date.now() - start;
    expect(elapsed).toBeGreaterThanOrEqual(40); // allow some slack
    expect(elapsed).toBeLessThan(200);
  });

  test("respects abort signal", async () => {
    const controller = new AbortController();
    setTimeout(() => controller.abort(), 10);

    try {
      await sleep("5s", controller.signal);
      expect(true).toBe(false);
    } catch (err) {
      // aborted
      expect(err).toBeDefined();
    }
  });
});
