import { expect, test } from "bun:test";
import fc from "fast-check";
import { history } from "../../../testing/arbitraries";
import type { Candidate } from "../types";
import { candidateList } from "./candidate-list";

const titleOf = (candidate: Candidate) => `${candidate.type}-${candidate.tmdbId}`;

test("every title of the history comes once, with the newest Share that found it", () => {
  fc.assert(
    fc.property(history, (shares) => {
      const listed = candidateList(shares).candidates;
      const titles = listed.map((line) => titleOf(line.candidate));
      expect(new Set(titles).size).toBe(titles.length);

      // `shares` is newest first: the first Share with a title is its newest.
      const newest = new Map<string, string>();
      for (const share of shares) {
        for (const candidate of share.candidates) {
          if (!newest.has(titleOf(candidate))) newest.set(titleOf(candidate), share.id);
        }
      }
      expect(new Map(listed.map((line) => [titleOf(line.candidate), line.share.id]))).toEqual(
        newest,
      );
    }),
  );
});

test("a Share is listed without a Candidate exactly when it has none", () => {
  fc.assert(
    fc.property(history, (shares) => {
      const without = candidateList(shares).sharesWithoutCandidate.map((share) => share.id);
      expect(without).toEqual(
        shares.filter((share) => share.candidates.length === 0).map((share) => share.id),
      );
    }),
  );
});
