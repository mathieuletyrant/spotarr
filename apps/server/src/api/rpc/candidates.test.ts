import { expect, test } from "bun:test";
import { createApp } from "../../app";
import { openDatabase } from "../../db";
import { RuleRepository } from "../../domain/auto-add/repository";
import { SettingsRepository } from "../../domain/settings/repository";
import { ShareRepository } from "../../domain/shares/repository";
import type { Candidate } from "../../domain/shares/types";

// No queue here: each Share is finished by hand, so the test decides what it found.
async function api() {
  const db = await openDatabase(":memory:");
  const shares = new ShareRepository(db);
  const app = createApp({
    rules: new RuleRepository(db),
    apiToken: () => "t",
    settings: new SettingsRepository(db),
    shares,
  });
  const listCandidates = async (token = "t") => {
    const res = await app.request("/api/spotarr.v1.SpotarrService/ListCandidates", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: "{}",
    });
    return { status: res.status, body: await res.json() };
  };
  return { shares, listCandidates };
}

const dune: Candidate = {
  tmdbId: 693134,
  type: "MOVIE",
  title: "Dune : Deuxième partie",
  year: 2024,
  posterUrl: "https://image.tmdb.org/t/p/w342/dune.jpg",
  tmdbRating: 8.1,
  confidence: 0.92,
  genres: ["Science-Fiction"],
  libraryState: "ABSENT",
};
const severance: Candidate = {
  tmdbId: 95396,
  type: "TV",
  title: "Severance",
  libraryState: "ABSENT",
};

async function found(shares: ShareRepository, source: string, candidates: Candidate[]) {
  const id = await shares.create({ url: `https://${source}/x` }, source);
  await shares.finish(id, { status: "READY", extractors: [], clues: {}, candidates }, 10);
  return id;
}

test("ListCandidates gives each title once, light, with the newest Share that found it", async () => {
  const { shares, listCandidates } = await api();
  await found(shares, "youtube.com", [dune]);
  const newest = await found(shares, "instagram.com", [dune, severance]);

  const { status, body } = await listCandidates();

  expect(status).toBe(200);
  expect(body.candidates).toHaveLength(2);
  expect(body.candidates[0]).toMatchObject({
    tmdbId: 693134,
    type: "MEDIA_TYPE_MOVIE",
    title: "Dune : Deuxième partie",
    year: 2024,
    posterUrl: "https://image.tmdb.org/t/p/w342/dune.jpg",
    tmdbRating: 8.1,
    confidence: 0.92,
    genres: ["Science-Fiction"],
    shareId: newest,
    source: "instagram.com",
  });
  expect(body.candidates[0].shareCreatedAt).toBeString();
  // What a list of titles does not show stays in GetShare.
  expect(body.candidates[0].overview).toBeUndefined();
  expect(body.candidates[1]).toMatchObject({ tmdbId: 95396, type: "MEDIA_TYPE_TV" });
});

test("ListCandidates lists apart the Shares with no Candidate, with their status", async () => {
  const { shares, listCandidates } = await api();
  const noMatch = await shares.create({ text: "nothing" }, "text");
  await shares.finish(
    noMatch,
    { status: "NO_MATCH", extractors: [], clues: {}, candidates: [] },
    10,
  );
  const queued = await shares.create({ url: "https://tiktok.com/x" }, "tiktok.com");

  const { body } = await listCandidates();

  expect(body.candidates).toBeUndefined();
  expect(body.sharesWithoutCandidate).toMatchObject([
    { id: queued, source: "tiktok.com", status: "IDENTIFICATION_STATUS_QUEUED" },
    { id: noMatch, source: "text", status: "IDENTIFICATION_STATUS_NO_MATCH" },
  ]);
});

test("ListCandidates answers an empty history, and refuses another token", async () => {
  const { listCandidates } = await api();
  expect((await listCandidates()).body).toEqual({});
  expect((await listCandidates("not-the-token")).status).toBe(401);
});
