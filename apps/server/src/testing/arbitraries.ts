import fc from "fast-check";
import type { Rule } from "../domain/auto-add/types";
import type {
  Addition,
  Candidate,
  IdentificationStatus,
  Share,
  Summary,
} from "../domain/shares/types";

// Random domain values for property tests. Ids come from a tiny range on
// purpose: collisions (the same title twice, a movie and a TV show sharing a
// TMDB id) are where the bugs were.

const type = fc.constantFrom<Candidate["type"]>("MOVIE", "TV");
const tmdbId = fc.integer({ min: 1, max: 3 });
const word = fc.constantFrom("Drama", "Comedy", "heist", "detective", "Dune", "space");

const libraryState = fc.constantFrom<Candidate["libraryState"]>(
  "ABSENT",
  "REQUESTED",
  "PARTIAL",
  "AVAILABLE",
);

export const identificationStatus = fc.constantFrom<IdentificationStatus>(
  "QUEUED",
  "PROCESSING",
  "READY",
  "NO_MATCH",
  "FAILED",
);

export const summary = fc.constantFrom<Summary>(
  "IN_PROGRESS",
  "TO_CHOOSE",
  "ADDED",
  "REQUESTED",
  "ALREADY_PRESENT",
  "NO_MATCH",
  "FAILED",
);

export const candidate: fc.Arbitrary<Candidate> = fc.record(
  {
    tmdbId,
    type,
    title: word,
    year: fc.integer({ min: 1990, max: 2030 }),
    releaseDate: fc.constantFrom("2020-01-01", "2026-10-14", "2027-06-01"),
    tmdbRating: fc.double({ min: 0, max: 10, noNaN: true }),
    tmdbVotes: fc.integer({ min: 0, max: 5000 }),
    confidence: fc.double({ min: 0, max: 1, noNaN: true }),
    libraryState,
    genres: fc.array(word, { maxLength: 3 }),
    keywords: fc.array(word, { maxLength: 3 }),
  },
  { requiredKeys: ["tmdbId", "type", "title", "libraryState"] },
);

export const addition: fc.Arbitrary<Addition> = fc.record({
  id: fc.uuid(),
  createdAt: fc
    .integer({ min: 0, max: 1000 })
    .map((s) => new Date(Date.UTC(2026, 9, 12, 0, 0, s)).toISOString()),
  tmdbId,
  type,
  target: fc.constant("SEERR" as const),
  status: fc.constantFrom<Addition["status"]>("ADDED", "REQUESTED", "ALREADY_PRESENT", "FAILED"),
  automatic: fc.boolean(),
});

export const rule: fc.Arbitrary<Rule> = fc.record(
  {
    id: fc.uuid(),
    name: word,
    enabled: fc.boolean(),
    action: fc.constantFrom<Rule["action"]>("SEERR_REQUEST", "SEERR_WATCHLIST", "SNUG_WATCHLIST"),
    type,
    onlyOne: fc.boolean(),
    minConfidence: fc.integer({ min: 1, max: 100 }),
    minRating: fc.double({ min: 0, max: 10, noNaN: true }),
    minVotes: fc.integer({ min: 0, max: 5000 }),
    unreleasedSkipsRating: fc.boolean(),
  },
  { requiredKeys: ["id", "name", "enabled", "action", "onlyOne", "unreleasedSkipsRating"] },
);

// A whole history, newest first, with unique ids that sort by creation time,
// as the repository returns it.
export const history: fc.Arbitrary<Share[]> = fc
  .array(
    fc.record({
      summary,
      candidates: fc.array(candidate, { maxLength: 3 }),
      text: fc.option(word, { nil: undefined }),
    }),
    { maxLength: 30 },
  )
  .map((rows) =>
    rows
      .map(
        (row, i): Share => ({
          id: `shr_${String(i).padStart(4, "0")}`,
          createdAt: new Date(Date.UTC(2026, 9, 12, 0, 0, i)).toISOString(),
          input: { text: row.text, hasImage: false },
          source: "text",
          identification: { status: "READY", extractors: [], clues: {} },
          candidates: row.candidates,
          additions: [],
          frames: [],
          summary: row.summary,
        }),
      )
      .reverse(),
  );
