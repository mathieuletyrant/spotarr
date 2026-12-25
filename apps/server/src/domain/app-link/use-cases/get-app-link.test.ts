import { afterEach, expect, mock, test } from "bun:test";
import { openDatabase } from "../../../db";
import { fakeFetch } from "../../../testing/fake-fetch";
import { SettingsRepository } from "../../settings/repository";
import { getAppLink } from "./get-app-link";

afterEach(() => mock.restore());

async function settingsWith(appLink: { name?: string; movieUrl?: string; tvUrl?: string }) {
  const settings = new SettingsRepository(await openDatabase(":memory:"));
  await settings.update({ identification: { tmdbToken: "tmdb" }, appLink });
  return settings;
}

const QUAI = { name: "Quai", movieUrl: "quai://movie/{tmdbId}", tvUrl: "quai://series/{tvdbId}" };

test("a movie's link carries its TMDB id, and asks TMDB nothing", async () => {
  fakeFetch({});
  expect(await getAppLink(await settingsWith(QUAI), "MOVIE", 603)).toEqual({
    name: "Quai",
    url: "quai://movie/603",
  });
});

test("a TV show's link carries the TVDB id TMDB knows it by", async () => {
  fakeFetch({ "/3/tv/95396/external_ids": { id: 95396, tvdb_id: 371980 } });
  expect(await getAppLink(await settingsWith(QUAI), "TV", 95396)).toEqual({
    name: "Quai",
    url: "quai://series/371980",
  });
});

test("no link set for a type gives none", async () => {
  fakeFetch({});
  const settings = await settingsWith({ movieUrl: "quai://movie/{tmdbId}" });
  expect(await getAppLink(settings, "TV", 95396)).toBeUndefined();
  expect(await getAppLink(await settingsWith({}), "MOVIE", 603)).toBeUndefined();
});

test("no TVDB id gives no link: none known, TMDB failing, or asked for a movie", async () => {
  fakeFetch({
    "/3/tv/2/external_ids": { id: 2, tvdb_id: null },
    "/3/tv/3/external_ids": 500,
  });
  const settings = await settingsWith({ ...QUAI, movieUrl: "app://movie/{tvdbId}" });
  expect(await getAppLink(settings, "TV", 2)).toBeUndefined();
  expect(await getAppLink(settings, "TV", 3)).toBeUndefined();
  expect(await getAppLink(settings, "MOVIE", 603)).toBeUndefined();
});

test("a link may use both ids, each more than once", async () => {
  fakeFetch({ "/3/tv/95396/external_ids": { id: 95396, tvdb_id: 371980 } });
  const settings = await settingsWith({
    tvUrl: "https://app.test/tv/{tmdbId}?tvdb={tvdbId}&again={tmdbId}",
  });
  expect(await getAppLink(settings, "TV", 95396)).toEqual({
    name: "",
    url: "https://app.test/tv/95396?tvdb=371980&again=95396",
  });
});
