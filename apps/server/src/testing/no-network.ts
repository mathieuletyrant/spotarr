// Preloaded before every test (bunfig.toml): a test that reaches a real
// service fails at once. Tests fake fetch with fakeFetch(), which replaces this.
import { SpotarrError } from "../errors";

globalThis.fetch = Object.assign(
  async (input: string | URL | Request) => {
    const url = input instanceof Request ? input.url : String(input);
    throw new SpotarrError("unavailable", `tests never reach the network: ${url}`);
  },
  { preconnect: () => {} },
);
