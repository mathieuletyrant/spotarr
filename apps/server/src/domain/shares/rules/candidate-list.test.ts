import { expect, test } from "bun:test";
import type { Candidate, Share } from "../types";
import { candidateList } from "./candidate-list";

function candidate(tmdbId: number, type: Candidate["type"] = "MOVIE"): Candidate {
  return { tmdbId, type, title: `Title ${tmdbId}`, libraryState: "ABSENT" };
}

function share(
  id: string,
  candidates: Candidate[],
  status: Share["identification"]["status"] = "READY",
): Share {
  return {
    id,
    createdAt: "2026-10-12T10:00:00.000Z",
    input: { url: "https://www.instagram.com/reel/abc", hasImage: false },
    source: "instagram.com",
    identification: { status, extractors: [], clues: {} },
    candidates,
    additions: [],
    frames: [],
    summary: "TO_CHOOSE",
  };
}

// What the list keeps of each line: enough to tell which Candidate of which Share.
function lines(shares: Share[]): string[] {
  return candidateList(shares).candidates.map(
    ({ candidate, share }) => `${share.id}:${candidate.type}-${candidate.tmdbId}`,
  );
}

test("newest Share first, then the Share's own order", () => {
  const history = [share("shr_2", [candidate(3), candidate(4)]), share("shr_1", [candidate(1)])];
  expect(lines(history)).toEqual(["shr_2:MOVIE-3", "shr_2:MOVIE-4", "shr_1:MOVIE-1"]);
});

test("a title found by two Shares comes once, with the newest", () => {
  const history = [share("shr_2", [candidate(1)]), share("shr_1", [candidate(1), candidate(2)])];
  expect(lines(history)).toEqual(["shr_2:MOVIE-1", "shr_1:MOVIE-2"]);
});

test("a movie and a TV show with the same TMDB id are two titles", () => {
  const history = [share("shr_1", [candidate(1, "MOVIE"), candidate(1, "TV")])];
  expect(lines(history)).toEqual(["shr_1:MOVIE-1", "shr_1:TV-1"]);
});

test("the Shares with no Candidate are listed apart, newest first", () => {
  const history = [
    share("shr_4", [], "PROCESSING"),
    share("shr_3", [candidate(1)]),
    share("shr_2", [], "NO_MATCH"),
    share("shr_1", [], "FAILED"),
  ];
  const list = candidateList(history);
  expect(list.sharesWithoutCandidate.map((s) => s.id)).toEqual(["shr_4", "shr_2", "shr_1"]);
  expect(list.candidates.map((line) => line.share.id)).toEqual(["shr_3"]);
});

test("an empty history gives two empty lists", () => {
  expect(candidateList([])).toEqual({ candidates: [], sharesWithoutCandidate: [] });
});
