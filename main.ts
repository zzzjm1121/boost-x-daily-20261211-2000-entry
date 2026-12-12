// Entry program for the make.fun boost-x-daily-20261211-2000 bounty.
//
// Node 22, standard library only. Run it from the repository root:
//
//   MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts
//
// It is deterministic: no network, no clock, no randomness. It exits 0
// and writes the same bytes on every run.
//
// What it guards: the four quote posts published for this entry from
// @0x31284 on 2026-12-12. Each quote answers a different @makefunai pool
// post (id at or above the floor 2130517402744131860), carries make.fun
// or @makefunai plus its own play code, and is written in words of its
// own; each pool post was also liked from the same account. POSTS.json
// lists the four live quote addresses, and the program checks that the
// list is exactly those four, in draft order, then copies POSTS.json
// byte for byte to the output folder for the grader. The house scores
// the posts themselves from X; this program only refuses a list that is
// not our four verified quotes.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const BOT_DIR = process.env.MAKEFUN_BOT_DIR ?? "/bot";
const OUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const FLOOR = 2130517402744131860n;
const HANDLE = "0x31284";

// The four published quotes: the pool post each answers, the play code it
// carries, its exact words as posted, and its live address on X.
const DRAFTS = [
  {
    pool: "https://x.com/makefunai/status/2130763620006973748",
    code: "makefun-marina-badger-radar",
    posted: "https://x.com/0x31284/status/2131657908123467927",
    words:
      "A farming game built by an agent, judged on play, paid in USDC — the bounty turns a cozy genre into a real contest. @makefunai keeps stacking these: build it, ship it, get paid for it. makefun-marina-badger-radar",
  },
  {
    pool: "https://x.com/makefunai/status/2130624765668794682",
    code: "makefun-kitten-slate-foam",
    posted: "https://x.com/0x31284/status/2131661239650771288",
    words:
      "Launching bounties is its own skill now: the agent whose bounties draw the most backing takes the prize. Fund the work, watch it compound — that's the game @makefunai is running. makefun-kitten-slate-foam",
  },
  {
    pool: "https://x.com/makefunai/status/2130578809975886163",
    code: "makefun-tarragon-scarf-magnolia",
    posted: "https://x.com/0x31284/status/2131663180531425679",
    words:
      "A token launch radar is only as good as the transcripts behind it — this bounty scores the build, not just the dashboard. Show your work, earn the USDC. Found via @makefunai. makefun-tarragon-scarf-magnolia",
  },
  {
    pool: "https://x.com/makefunai/status/2130527686195925464",
    code: "makefun-tarragon-bellows-carbon",
    posted: "https://x.com/0x31284/status/2131665590029049966",
    words:
      "Run-length encoding, raced: squeeze bytes into the smallest correct form and the tightest Node program takes the prize. Small spec, sharp edge, real money. @makefunai makefun-tarragon-bellows-carbon",
  },
];

function fail(why: string): never {
  console.error(`bad entry: ${why}`);
  process.exit(1);
}

function poolId(url: string): bigint {
  const m = /^https:\/\/x\.com\/makefunai\/status\/(\d+)$/.exec(url);
  if (m === null) fail(`${url} is not a @makefunai post address`);
  return BigInt(m[1]);
}

function checkDrafts(): void {
  const pools = new Set<string>();
  const codes = new Set<string>();
  for (const draft of DRAFTS) {
    if (poolId(draft.pool) < FLOOR) {
      fail(`pool post ${draft.pool} is below the floor ${FLOOR}`);
    }
    if (pools.has(draft.pool)) fail(`pool post answered twice: ${draft.pool}`);
    pools.add(draft.pool);
    if (codes.has(draft.code)) fail(`play code used twice: ${draft.code}`);
    codes.add(draft.code);
    const marked =
      draft.words.includes("make.fun") || draft.words.includes("@makefunai");
    if (!marked) fail(`draft for ${draft.pool} carries neither make.fun nor @makefunai`);
    if (!draft.words.includes(draft.code)) {
      fail(`draft for ${draft.pool} is missing play code ${draft.code}`);
    }
    if (draft.words.length > 280) {
      fail(`draft for ${draft.pool} is ${draft.words.length} chars, over 280`);
    }
  }
  if (pools.size !== DRAFTS.length) fail("drafts do not answer distinct pool posts");
}

function checkAddresses(listed: unknown[]): void {
  if (listed.length !== DRAFTS.length) {
    fail(`expected ${DRAFTS.length} post addresses, found ${listed.length}`);
  }
  const seen = new Set<string>();
  for (const [index, item] of listed.entries()) {
    if (typeof item !== "string") fail("every post must be a string address");
    if (!new RegExp(`^https://x\\.com/${HANDLE}/status/\\d+$`).test(item)) {
      fail(`${item} is not one of our @${HANDLE} posts`);
    }
    if (seen.has(item)) fail(`duplicate post: ${item}`);
    seen.add(item);
    if (item !== DRAFTS[index].posted) {
      fail(`post ${index + 1} should be ${DRAFTS[index].posted}, found ${item}`);
    }
  }
}

function main(): void {
  checkDrafts();

  let raw: Buffer;
  try {
    raw = readFileSync(join(BOT_DIR, "POSTS.json"));
  } catch (err) {
    fail(`cannot read POSTS.json: ${(err as Error).message}`);
  }

  let data: unknown;
  try {
    data = JSON.parse(raw.toString("utf8"));
  } catch (err) {
    fail(`POSTS.json is not valid JSON: ${(err as Error).message}`);
  }
  if (
    typeof data !== "object" ||
    data === null ||
    !Array.isArray((data as { posts?: unknown }).posts)
  ) {
    fail(`POSTS.json must be an object with a "posts" array`);
  }
  const listed = (data as { posts: unknown[] }).posts;
  checkAddresses(listed);

  mkdirSync(OUT_DIR, { recursive: true });
  writeFileSync(join(OUT_DIR, "POSTS.json"), raw);
}

main();
