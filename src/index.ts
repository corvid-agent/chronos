/**
 * @corvid-agent/chronos
 *
 * Duration parsing, formatting, and arithmetic.
 * Parse human-readable durations like "2h30m" to milliseconds and back.
 * Zero dependencies. TypeScript-first.
 */

// ── Constants ──────────────────────────────────────────────────────────

const MS = 1;
const SECOND = 1000 * MS;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const WEEK = 7 * DAY;

/** Unit multipliers in milliseconds */
export const UNITS: Record<string, number> = {
  ms: MS,
  millisecond: MS,
  milliseconds: MS,
  s: SECOND,
  sec: SECOND,
  second: SECOND,
  seconds: SECOND,
  m: MINUTE,
  min: MINUTE,
  minute: MINUTE,
  minutes: MINUTE,
  h: HOUR,
  hr: HOUR,
  hour: HOUR,
  hours: HOUR,
  d: DAY,
  day: DAY,
  days: DAY,
  w: WEEK,
  week: WEEK,
  weeks: WEEK,
};

// ── Types ──────────────────────────────────────────────────────────────

export interface Duration {
  /** Total duration in milliseconds */
  ms: number;
  /** Broken down components */
  weeks: number;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  milliseconds: number;
}

export interface FormatOptions {
  /** Longest unit to display (default: "w") */
  largest?: "w" | "d" | "h" | "m" | "s" | "ms";
  /** Smallest unit to display (default: "ms") */
  smallest?: "w" | "d" | "h" | "m" | "s" | "ms";
  /** Use long unit names like "hours" instead of "h" (default: false) */
  long?: boolean;
  /** Separator between parts (default: " ") */
  separator?: string;
  /** Include zero values (default: false) */
  includeZeros?: boolean;
}

// ── Errors ─────────────────────────────────────────────────────────────

export class ParseError extends Error {
  constructor(input: string, reason: string) {
    super(`Cannot parse duration "${input}": ${reason}`);
    this.name = "ParseError";
  }
}

// ── Parser ─────────────────────────────────────────────────────────────

// Matches patterns like: "2h", "30m", "500ms", "1.5s"
const TOKEN_REGEX = /(\d+(?:\.\d+)?)\s*(ms|milliseconds?|s|sec|seconds?|m|min|minutes?|h|hr|hours?|d|days?|w|weeks?)/gi;

/**
 * Parse a duration string into milliseconds.
 *
 * Supports formats:
 * - "2h30m" → 9000000
 * - "1.5s" → 1500
 * - "1 hour 30 minutes" → 5400000
 * - "500ms" → 500
 * - 5000 → 5000 (passthrough)
 *
 * @example
 * ```ts
 * import { parse } from "@corvid-agent/chronos";
 *
 * parse("2h30m");       // 9000000
 * parse("1.5s");        // 1500
 * parse("1d 12h");      // 129600000
 * parse(5000);          // 5000
 * ```
 */
export function parse(input: string | number): number {
  if (typeof input === "number") {
    if (!isFinite(input) || input < 0) {
      throw new ParseError(String(input), "must be a non-negative finite number");
    }
    return input;
  }

  const trimmed = input.trim();
  if (!trimmed) {
    throw new ParseError(input, "empty string");
  }

  // Try pure number
  const num = Number(trimmed);
  if (!isNaN(num)) {
    if (num < 0) throw new ParseError(input, "must be non-negative");
    return num;
  }

  let total = 0;
  let matched = false;

  // Reset regex lastIndex
  TOKEN_REGEX.lastIndex = 0;

  let match: RegExpExecArray | null;
  while ((match = TOKEN_REGEX.exec(trimmed)) !== null) {
    matched = true;
    const value = parseFloat(match[1]);
    const unit = match[2].toLowerCase();
    const multiplier = UNITS[unit];
    if (multiplier === undefined) {
      throw new ParseError(input, `unknown unit "${unit}"`);
    }
    total += value * multiplier;
  }

  if (!matched) {
    throw new ParseError(input, "no valid duration tokens found");
  }

  return Math.round(total);
}

// ── Decompose ──────────────────────────────────────────────────────────

/**
 * Break down milliseconds into a Duration object.
 *
 * @example
 * ```ts
 * decompose(90061001);
 * // { ms: 90061001, weeks: 0, days: 1, hours: 1, minutes: 1, seconds: 1, milliseconds: 1 }
 * ```
 */
export function decompose(ms: number): Duration {
  let remaining = Math.abs(Math.round(ms));

  const weeks = Math.floor(remaining / WEEK);
  remaining %= WEEK;
  const days = Math.floor(remaining / DAY);
  remaining %= DAY;
  const hours = Math.floor(remaining / HOUR);
  remaining %= HOUR;
  const minutes = Math.floor(remaining / MINUTE);
  remaining %= MINUTE;
  const seconds = Math.floor(remaining / SECOND);
  remaining %= SECOND;
  const milliseconds = remaining;

  return { ms: Math.round(ms), weeks, days, hours, minutes, seconds, milliseconds };
}

// ── Formatter ──────────────────────────────────────────────────────────

const UNIT_ORDER = ["w", "d", "h", "m", "s", "ms"] as const;

const LONG_NAMES: Record<string, [string, string]> = {
  w: ["week", "weeks"],
  d: ["day", "days"],
  h: ["hour", "hours"],
  m: ["minute", "minutes"],
  s: ["second", "seconds"],
  ms: ["millisecond", "milliseconds"],
};

function getUnitValue(d: Duration, unit: string): number {
  switch (unit) {
    case "w": return d.weeks;
    case "d": return d.days;
    case "h": return d.hours;
    case "m": return d.minutes;
    case "s": return d.seconds;
    case "ms": return d.milliseconds;
    default: return 0;
  }
}

const UNIT_MS: Record<string, number> = {
  w: WEEK,
  d: DAY,
  h: HOUR,
  m: MINUTE,
  s: SECOND,
  ms: MS,
};

/**
 * Format milliseconds as a human-readable duration string.
 *
 * @example
 * ```ts
 * format(9000000);          // "2h 30m"
 * format(90061001);         // "1d 1h 1m 1s 1ms"
 * format(3600000, { long: true }); // "1 hour"
 * ```
 */
export function format(ms: number | string, options: FormatOptions = {}): string {
  const totalMs = typeof ms === "string" ? parse(ms) : ms;
  const {
    largest = "w",
    smallest = "ms",
    long = false,
    separator = " ",
    includeZeros = false,
  } = options;

  if (totalMs === 0) {
    return long ? "0 milliseconds" : "0ms";
  }

  const largestIdx = UNIT_ORDER.indexOf(largest);
  const smallestIdx = UNIT_ORDER.indexOf(smallest);
  const parts: string[] = [];

  // Decompose manually respecting largest/smallest bounds
  let remaining = Math.abs(Math.round(totalMs));

  for (let i = largestIdx; i <= smallestIdx; i++) {
    const unit = UNIT_ORDER[i];
    const unitMs = UNIT_MS[unit];
    const value = Math.floor(remaining / unitMs);
    remaining %= unitMs;

    if (value === 0 && !includeZeros) continue;

    if (long) {
      const [singular, plural] = LONG_NAMES[unit];
      parts.push(`${value} ${value === 1 ? singular : plural}`);
    } else {
      parts.push(`${value}${unit}`);
    }
  }

  return parts.length > 0 ? parts.join(separator) : (long ? "0 milliseconds" : "0ms");
}

// ── Arithmetic ─────────────────────────────────────────────────────────

/**
 * Add multiple durations together.
 *
 * @example
 * ```ts
 * add("1h", "30m", 5000); // 5405000
 * ```
 */
export function add(...durations: Array<string | number>): number {
  return durations.reduce<number>((sum, d) => sum + parse(d), 0);
}

/**
 * Subtract durations from the first one. Result is clamped to 0.
 *
 * @example
 * ```ts
 * subtract("2h", "30m"); // 5400000
 * ```
 */
export function subtract(from: string | number, ...durations: Array<string | number>): number {
  const total = durations.reduce<number>((sum, d) => sum + parse(d), 0);
  return Math.max(0, parse(from) - total);
}

// ── Comparison ─────────────────────────────────────────────────────────

/**
 * Compare two durations. Returns negative if a < b, 0 if equal, positive if a > b.
 */
export function compare(a: string | number, b: string | number): number {
  return parse(a) - parse(b);
}

/** Check if duration a is longer than b */
export function isLonger(a: string | number, b: string | number): boolean {
  return parse(a) > parse(b);
}

/** Check if duration a is shorter than b */
export function isShorter(a: string | number, b: string | number): boolean {
  return parse(a) < parse(b);
}

/** Get the longer of two durations */
export function max(...durations: Array<string | number>): number {
  return Math.max(...durations.map(parse));
}

/** Get the shorter of two durations */
export function min(...durations: Array<string | number>): number {
  return Math.min(...durations.map(parse));
}

// ── Convenience ────────────────────────────────────────────────────────

/** Convert to seconds */
export function toSeconds(input: string | number): number {
  return parse(input) / SECOND;
}

/** Convert to minutes */
export function toMinutes(input: string | number): number {
  return parse(input) / MINUTE;
}

/** Convert to hours */
export function toHours(input: string | number): number {
  return parse(input) / HOUR;
}

/** Convert to days */
export function toDays(input: string | number): number {
  return parse(input) / DAY;
}

/**
 * Create a duration from individual components.
 *
 * @example
 * ```ts
 * from({ hours: 2, minutes: 30 }); // 9000000
 * ```
 */
export function from(parts: {
  weeks?: number;
  days?: number;
  hours?: number;
  minutes?: number;
  seconds?: number;
  milliseconds?: number;
}): number {
  return (
    (parts.weeks ?? 0) * WEEK +
    (parts.days ?? 0) * DAY +
    (parts.hours ?? 0) * HOUR +
    (parts.minutes ?? 0) * MINUTE +
    (parts.seconds ?? 0) * SECOND +
    (parts.milliseconds ?? 0) * MS
  );
}

/**
 * Create a promise that resolves after the given duration.
 *
 * @example
 * ```ts
 * await sleep("500ms");
 * await sleep("2s");
 * ```
 */
export function sleep(duration: string | number, signal?: AbortSignal): Promise<void> {
  const ms = parse(duration);
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(signal.reason ?? new DOMException("Aborted", "AbortError"));
      return;
    }
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener("abort", () => {
      clearTimeout(timer);
      reject(signal.reason ?? new DOMException("Aborted", "AbortError"));
    }, { once: true });
  });
}
