import { RouterContextProvider } from "react-router";
import { beforeEach, expect, test, vi } from "vitest";
import { getHarAktivDagpengerett } from "./models/getAktivDagpengerett.server";
import { hentBeregninger } from "./models/hentBeregninger.server";
import { loader } from "./root";
import type { RootLoaderType } from "./root";

vi.mock("@sanity/client", () => ({
  createClient: () => ({ fetch: async () => ({}) }),
}));

vi.mock("./unleash", () => ({
  unleash: { isEnabled: () => false },
}));

vi.mock("./models/decorator.server", () => ({
  getDecoratorHTML: async () => ({}),
}));

vi.mock("./models/getSession.server", () => ({
  getSession: async () => ({ status: "success", data: {} }),
}));

vi.mock("./models/getAktivDagpengerett.server", () => ({
  getHarAktivDagpengerett: vi.fn(),
}));

vi.mock("./models/hentBeregninger.server", () => ({
  hentBeregninger: vi.fn(),
}));

vi.mock("./models/hentSøknader.server", () => ({
  hentSøknader: async () => ({
    status: "success",
    data: { fullførteSøknader: [], påbegyntesøknad: null },
  }),
}));

vi.mock("./models/hentArbeidssøkerStatus.server", () => ({
  hentArbeidssøkerStatus: async () => "REGISTRERT",
}));

vi.mock("./models/getBankAccountNumber.server", () => ({
  getBankAccountNumber: async () => ({ status: "success", data: null }),
}));

vi.mock("./models/getSAFJournalposter.server", () => ({
  getSAFJournalposter: async () => ({ status: "success", data: [] }),
}));

vi.mock("./models/hentMeldekort.server", () => ({
  hentMeldekort: async () => ({ status: "success", data: null }),
}));

beforeEach(() => {
  vi.resetAllMocks();
});

test.each([
  { status: "success", data: false },
  { status: "error", error: { statusCode: 500, statusText: "Kunne ikke hente dagpengerett" } },
] as const)("henter ikke beregninger uten bekreftet aktiv rett ($status)", async (rettighet) => {
  vi.mocked(getHarAktivDagpengerett).mockResolvedValue(rettighet);

  const result = await loader({
    request: new Request("http://localhost"),
    url: new URL("http://localhost"),
    pattern: "/",
    params: {},
    context: new RouterContextProvider(),
  });

  expect(hentBeregninger).not.toHaveBeenCalled();
  await expect(result.beregninger).resolves.toEqual({ status: "success", data: null });
  expect(result.aktivDagpengerett).toEqual(rettighet);
});

test("henter beregninger med samme request når aktiv dagpengerett er bekreftet", async () => {
  vi.mocked(getHarAktivDagpengerett).mockResolvedValue({ status: "success", data: true });
  const beregninger = {
    status: "success",
    data: {
      fraOgMedDagpengerPeriode: "2026-06-01",
      tilOgMedDagpengerPeriode: null,
      sats: 1000,
      utbetaltBeløp: 10000,
      gjenståendeDager: 104,
    },
  } as const;
  vi.mocked(hentBeregninger).mockResolvedValue(beregninger);
  const request = new Request("http://localhost");

  const result = await loader({
    request,
    url: new URL(request.url),
    pattern: "/",
    params: {},
    context: new RouterContextProvider(),
  });

  expect(getHarAktivDagpengerett).toHaveBeenCalledTimes(1);
  expect(hentBeregninger).toHaveBeenCalledExactlyOnceWith(request);
  await expect(result.beregninger).resolves.toEqual(beregninger);
});

test("returnerer sidens data uten å vente på beregningene", async () => {
  vi.mocked(getHarAktivDagpengerett).mockResolvedValue({ status: "success", data: true });
  let resolve!: (value: Awaited<RootLoaderType["beregninger"]>) => void;
  const promise = new Promise<Awaited<RootLoaderType["beregninger"]>>((resolvePromise) => {
    resolve = resolvePromise;
  });
  vi.mocked(hentBeregninger).mockReturnValue(promise);

  const result = await loader({
    request: new Request("http://localhost"),
    url: new URL("http://localhost"),
    pattern: "/",
    params: {},
    context: new RouterContextProvider(),
  });

  expect(result.aktivDagpengerett).toEqual({ status: "success", data: true });
  expect(result.soknader.status).toBe("success");
  expect(hentBeregninger).toHaveBeenCalledTimes(1);

  resolve({ status: "success", data: null });
  await expect(result.beregninger).resolves.toEqual({ status: "success", data: null });
});
