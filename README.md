# @corvid-agent/chronos

[![CI](https://github.com/corvid-agent/chronos/actions/workflows/ci.yml/badge.svg)](https://github.com/corvid-agent/chronos/actions/workflows/ci.yml)
[![npm](https://img.shields.io/npm/v/@corvid-agent/chronos)](https://www.npmjs.com/package/@corvid-agent/chronos)
![zero deps](https://img.shields.io/badge/dependencies-0-brightgreen)

Duration parsing, formatting, and arithmetic. Parse human-readable durations like `"2h30m"` to milliseconds and back. Zero dependencies. TypeScript-first.

## Install

```bash
npm install @corvid-agent/chronos
```

## Usage

### Parse

```ts
import { parse } from "@corvid-agent/chronos";

parse("2h30m");           // 9000000
parse("1.5s");            // 1500
parse("1 hour 30 minutes"); // 5400000
parse("500ms");           // 500
parse(5000);              // 5000 (passthrough)
```

### Format

```ts
import { format } from "@corvid-agent/chronos";

format(9000000);                        // "2h 30m"
format(3600000, { long: true });        // "1 hour"
format(90061001, { smallest: "s" });    // "1d 1h 1m 1s"
format("2h30m", { separator: ", " });   // "2h, 30m"
```

### Arithmetic

```ts
import { add, subtract } from "@corvid-agent/chronos";

add("1h", "30m", "5s");    // 5405000
subtract("2h", "30m");      // 5400000
```

### Compare

```ts
import { compare, isLonger, isShorter, max, min } from "@corvid-agent/chronos";

isLonger("2h", "90m");   // true
isShorter("30m", "1h");  // true
max("1h", "30m", "2h");  // 7200000
min("1h", "30m", "2h");  // 1800000
```

### Convert

```ts
import { toSeconds, toMinutes, toHours, toDays } from "@corvid-agent/chronos";

toSeconds("1m");   // 60
toMinutes("1h");   // 60
toHours("90m");    // 1.5
toDays("48h");     // 2
```

### Build from components

```ts
import { from } from "@corvid-agent/chronos";

from({ hours: 2, minutes: 30 });  // 9000000
from({ weeks: 1, days: 2 });      // 777600000
```

### Sleep

```ts
import { sleep } from "@corvid-agent/chronos";

await sleep("500ms");
await sleep("2s");
```

## Supported Units

| Short | Long | Example |
|-------|------|---------|
| `ms` | `milliseconds` | `"500ms"` |
| `s` | `seconds` | `"30s"` |
| `m` | `minutes` | `"5m"` |
| `h` | `hours` | `"2h"` |
| `d` | `days` | `"1d"` |
| `w` | `weeks` | `"1w"` |

## License

MIT
