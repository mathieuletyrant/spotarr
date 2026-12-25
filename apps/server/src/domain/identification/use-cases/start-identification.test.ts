import { afterEach, expect, mock, test } from "bun:test";
import { getGetMovieMovieIdResponseMock } from "../../../integrations/seerr/gen/seerr.faker";
import { fakeFetch } from "../../../testing/fake-fetch";
import { SettingsSchema } from "../../settings/schema";
import { libraryStateFrom } from "./start-identification";

afterEach(() => mock.restore());

test("without Seerr, a Candidate is ABSENT and nobody is asked", async () => {
  const fetched = fakeFetch({});
  const libraryState = libraryStateFrom(SettingsSchema.parse({}));

  expect(await libraryState("MOVIE", 550)).toBe("ABSENT");
  expect(fetched).not.toHaveBeenCalled();
});

test("with Seerr, Seerr is asked", async () => {
  const fetched = fakeFetch({
    "/api/v1/movie/550": getGetMovieMovieIdResponseMock({ mediaInfo: undefined }),
  });
  const settings = SettingsSchema.parse({ seerr: { url: "http://seerr.test", apiKey: "key" } });

  expect(await libraryStateFrom(settings)("MOVIE", 550)).toBe("ABSENT");
  expect(fetched).toHaveBeenCalledTimes(1);
});
