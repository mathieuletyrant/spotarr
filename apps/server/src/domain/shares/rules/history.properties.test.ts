import { expect, test } from "bun:test";
import fc from "fast-check";
import { history, summary } from "../../../testing/arbitraries";
import type { Share } from "../types";
import { countByGenre, type HistoryRequest, historyPage } from "./history";

const filters = fc.record({
  summaries: fc.array(summary, { maxLength: 2 }),
  query: fc.option(fc.constantFrom("dune", "DRAMA", "x"), { nil: undefined }),
  genres: fc.array(fc.constantFrom("Drama", "Comedy"), { maxLength: 1 }),
});

// Follows the cursor to the last page.
function allPages(shares: Share[], request: HistoryRequest): Share[] {
  const seen: Share[] = [];
  let cursor: string | undefined;
  for (let i = 0; i <= shares.length; i++) {
    const page = historyPage(shares, { ...request, cursor });
    seen.push(...page.shares);
    cursor = page.nextCursor;
    if (!cursor) return seen;
  }
  throw new Error("the cursor never ends");
}

// #121: a negative page size returned almost the whole history.
test("a page size below 1 is refused, any other gives at most 100", () => {
  fc.assert(
    fc.property(history, fc.integer({ min: -1000, max: 1000 }), (shares, limit) => {
      if (limit < 1) {
        expect(() => historyPage(shares, { summaries: [], limit })).toThrow("page_size");
        return;
      }
      const page = historyPage(shares, { summaries: [], limit });
      expect(page.shares.length).toBeLessThanOrEqual(Math.min(limit, 100));
    }),
  );
});

test("following the cursor shows every matching Share once, newest first", () => {
  fc.assert(
    fc.property(history, filters, fc.integer({ min: 1, max: 7 }), (shares, filter, limit) => {
      const everything = historyPage(shares, { ...filter, limit: 100 }).shares;
      expect(allPages(shares, { ...filter, limit })).toEqual(everything);
    }),
  );
});

test("no filter shows the whole history; the counts add up to it", () => {
  fc.assert(
    fc.property(history, (shares) => {
      const page = historyPage(shares, { summaries: [], limit: 100 });
      expect(page.shares).toEqual(shares);
      expect(page.total).toBe(shares.length);
      const counted = [...page.counts.values()].reduce((a, b) => a + b, 0);
      expect(counted).toBe(shares.length);
    }),
  );
});

test("a genre counts each Share at most once, most Shares first", () => {
  fc.assert(
    fc.property(history, (shares) => {
      const counts = countByGenre(shares);
      for (const { count } of counts) expect(count).toBeLessThanOrEqual(shares.length);
      for (let i = 1; i < counts.length; i++) {
        expect(counts[i - 1]?.count).toBeGreaterThanOrEqual(counts[i]?.count ?? 0);
      }
    }),
  );
});
