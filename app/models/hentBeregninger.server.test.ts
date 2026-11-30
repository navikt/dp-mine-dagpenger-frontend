import { afterEach, expect, test, vi } from "vitest";
import { logger } from "~/utils/logger.utils";
import { hentBeregninger } from "./hentBeregninger.server";

vi.mock("~/utils/env.utils", () => ({
  getEnv: () => "https://innsyn.test",
}));

vi.mock("~/utils/auth.utils.server", () => ({
  getDPInnsynOboToken: async () => "test-token",
}));

vi.mock("~/utils/logger.utils", () => ({
  logger: { info: vi.fn(), error: vi.fn() },
}));

afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

test("henter beregningsobjektet fra dp-innsyn med brukerens token", async () => {
  const data = {
    fraOgMedDagpengerPeriode: "2026-06-01",
    tilOgMedDagpengerPeriode: null,
    sats: 1000,
    utbetaltBeløp: 10000,
    gjenståendeDager: 0,
  };
  const fetchMock = vi.fn().mockResolvedValue(Response.json(data));
  vi.stubGlobal("fetch", fetchMock);

  await expect(hentBeregninger(new Request("http://localhost"))).resolves.toEqual({
    status: "success",
    data,
  });
  expect(fetchMock).toHaveBeenCalledWith(
    "https://innsyn.test/beregninger",
    expect.objectContaining({ headers: { Authorization: "Bearer test-token" } })
  );
});

test("behandler 204 som utilgjengelige beregningsdata, ikke null gjenstående dager", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 204 })));

  await expect(hentBeregninger(new Request("http://localhost"))).resolves.toEqual({
    status: "success",
    data: null,
  });
  expect(logger.info).toHaveBeenCalled();
});

test.each([401, 500])("returnerer og logger feil ved HTTP %s", async (statusCode) => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: statusCode })));

  await expect(hentBeregninger(new Request("http://localhost"))).resolves.toEqual({
    status: "error",
    error: { statusCode, statusText: "Klarte ikke hente beregninger" },
  });
  expect(logger.error).toHaveBeenCalledWith(expect.objectContaining({ statusCode }));
});

test("returnerer og logger feil ved timeout", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockRejectedValue(new DOMException("Timeout", "TimeoutError"))
  );

  await expect(hentBeregninger(new Request("http://localhost"))).resolves.toEqual({
    status: "error",
    error: { statusCode: 500, statusText: "Klarte ikke hente beregninger" },
  });
  expect(logger.error).toHaveBeenCalledWith(
    expect.objectContaining({ errorType: "TimeoutError" })
  );
});
