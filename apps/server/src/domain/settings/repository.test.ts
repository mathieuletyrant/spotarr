import { expect, test } from "bun:test";
import { openDatabase } from "../../db";
import { SettingsRepository } from "./repository";

async function repository() {
  return new SettingsRepository(await openDatabase(":memory:"));
}

test("an empty database gives the defaults", async () => {
  const s = await (await repository()).get();
  expect(s.identification.llmApiUrl).toBe("https://openrouter.ai/api/v1");
  expect(s.identification.language).toBe("fr-FR");
  expect(s.identification.effort).toBe("low");
  expect(s.seerr).toEqual({ url: "", apiKey: "", requestUserId: "" });
  expect(s.jellyfin).toEqual({ url: "", apiKey: "", user: "", collection: "Spotted" });
  expect(s.extraction).toEqual({
    framesPerVideo: 6,
    maxVideoMb: 200,
    concurrency: 2,
  });
});

test("an update changes only the fields given, and types survive storage", async () => {
  const settings = await repository();
  await settings.update({ seerr: { url: "http://seerr:5055" }, extraction: { concurrency: 1 } });
  await settings.update({ identification: { language: "en-US" } });

  const s = await settings.get();
  expect(s.seerr).toEqual({ url: "http://seerr:5055", apiKey: "", requestUserId: "" });
  expect(s.extraction.concurrency).toBe(1);
  expect(s.extraction.framesPerVideo).toBe(6);
  expect(s.identification.language).toBe("en-US");
});

test("an invalid value is refused and nothing is saved", async () => {
  const settings = await repository();
  const bad = settings.update({ seerr: { url: "not a url" }, extraction: { concurrency: 1 } });
  await expect(bad).rejects.toThrow();
  expect((await settings.get()).extraction.concurrency).toBe(2);
  await expect(settings.update({ identification: { effort: "extreme" } })).rejects.toThrow();
  await expect(settings.update({ jellyfin: { collection: "  " } })).rejects.toThrow();
});

test("the API token is read-only for update, set only by setApiToken", async () => {
  const settings = await repository();
  await settings.setApiToken("tok");
  await settings.update({ seerr: { apiKey: "k" }, access: { apiToken: "hijack" } });

  const s = await settings.get();
  expect(s.access.apiToken).toBe("tok");
  expect(s.seerr.apiKey).toBe("k");
});

test("the MCP token is read-only for update, set only by setMcpToken", async () => {
  const settings = await repository();
  await settings.setMcpToken("mcp");
  await settings.update({ access: { mcpToken: "hijack" } });

  expect((await settings.get()).access.mcpToken).toBe("mcp");
});

test("a Share's main Action is chosen by type, and Snug never for movies", async () => {
  const settings = await repository();
  expect((await settings.get()).shareActions).toEqual({ movie: "", tv: "" });

  await settings.update({ shareActions: { movie: "SEERR_WATCHLIST", tv: "SNUG_WATCHLIST" } });
  expect((await settings.get()).shareActions).toEqual({
    movie: "SEERR_WATCHLIST",
    tv: "SNUG_WATCHLIST",
  });

  await expect(settings.update({ shareActions: { movie: "SNUG_WATCHLIST" } })).rejects.toThrow();
});

test("the App link's links are templates of any app, but never javascript:", async () => {
  const settings = await repository();
  expect((await settings.get()).appLink).toEqual({ name: "", movieUrl: "", tvUrl: "" });

  const saved = await settings.update({
    appLink: { name: " Quai ", movieUrl: "quai://movie/{tmdbId}", tvUrl: "quai://series/{tvdbId}" },
  });
  expect(saved.appLink).toEqual({
    name: "Quai",
    movieUrl: "quai://movie/{tmdbId}",
    tvUrl: "quai://series/{tvdbId}",
  });

  await expect(settings.update({ appLink: { movieUrl: "movie/{tmdbId}" } })).rejects.toThrow();
  await expect(
    settings.update({ appLink: { tvUrl: "javascript://%0Aalert({tmdbId})" } }),
  ).rejects.toThrow();
  // Emptied: no link for that type any more.
  expect((await settings.update({ appLink: { movieUrl: "" } })).appLink.movieUrl).toBe("");
});
