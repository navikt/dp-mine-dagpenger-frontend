import { HttpResponse, http } from "msw";
import { setupServer } from "msw/node";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getSAFJournalposter } from "~/models/getSAFJournalposter.server";
import { logger } from "~/utils/logger.utils";
import { teamLogs } from "./loggTilTeamLogs.server";

vi.mock("@navikt/oasis", () => ({
  parseIdportenToken: () => ({ ok: true, pid: "syntetisk-testbruker" }),
}));
vi.mock("~/utils/auth.utils.server", () => ({
  getSAFToken: async () => "syntetisk-testverdi",
}));
vi.mock("~/utils/logger.utils", () => ({ logger: { warn: vi.fn() } }));

const forventetPayload = {
  google_cloud_project: "test-project",
  nais_namespace_name: "teamdagpenger",
  nais_pod_name: "test-pod",
  nais_container_name: "dp-mine-dagpenger-frontend",
  level: "ERROR",
  message: "Feilet ved henting av journalposter",
};

describe("SAF-feil i Team Logs", () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    vi.stubEnv("TEAM_LOGS_URL", "http://team-logs.test");
    vi.stubEnv("GOOGLE_CLOUD_PROJECT", "test-project");
    vi.stubEnv("NAIS_NAMESPACE", "teamdagpenger");
    vi.stubEnv("NAIS_POD_NAME", "test-pod");
    vi.stubEnv("NAIS_APP_NAME", "dp-mine-dagpenger-frontend");

    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.resetAllMocks();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("sender feilmeldingen til Team Logs", async () => {
    await teamLogs.error(new Error("Noe gikk galt"));

    expect(fetchMock).toHaveBeenCalledExactlyOnceWith("http://team-logs.test", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...forventetPayload,
        message: "Noe gikk galt",
      }),
    });
    expect(logger.warn).not.toHaveBeenCalled();
  });

  it.each([
    ["warn", "WARNING"],
    ["info", "INFO"],
  ] as const)("sender %s med level %s", async (metode, level) => {
    await teamLogs[metode]("Melding");

    expect(fetchMock).toHaveBeenCalledOnce();
    expect(JSON.parse(fetchMock.mock.calls[0][1]?.body as string)).toEqual({
      ...forventetPayload,
      level,
      message: "Melding",
    });
  });

  it("sender Team Logs-payload når SAF svarer HTTP 500", async () => {
    vi.unstubAllGlobals();
    vi.stubEnv("SAF_URL", "http://saf.test");

    let payload: unknown;
    const saf500 = vi.fn(() =>
      HttpResponse.json({ errors: [{ message: "Simulert SAF-feil" }] }, { status: 500 })
    );
    const server = setupServer(
      http.post("http://saf.test/graphql", saf500),
      http.post("http://team-logs.test", async ({ request }) => {
        payload = await request.json();
        return new HttpResponse(null, { status: 204 });
      })
    );
    server.listen({ onUnhandledRequest: "error" });

    try {
      const resultat = await getSAFJournalposter(new Request("http://localhost"));

      expect(saf500).toHaveBeenCalledOnce();
      expect(resultat).toEqual({
        status: "error",
        error: { statusCode: 500, statusText: "Feilet ved henting av journalposter" },
      });
      await expect
        .poll(() => payload)
        .toEqual({
          ...forventetPayload,
          message: expect.stringMatching(/^Simulert SAF-feil: /),
        });
      expect(JSON.stringify(payload)).not.toContain("syntetisk-testverdi");
    } finally {
      server.close();
    }
  });

  it("sender ikke loggmeldingen uten Nais-metadata", async () => {
    vi.stubEnv("NAIS_POD_NAME", undefined);
    await teamLogs.error(new Error("Simulert SAF-feil"));

    expect(fetchMock).not.toHaveBeenCalled();
    expect(logger.warn).toHaveBeenCalledExactlyOnceWith(
      "Kan ikke sende til Team Logs: mangler Nais-metadata"
    );
  });

  it.each(["nettverksfeil", "HTTP-feil"])("logger en fast melding ved %s", async (feil) => {
    const detaljer = "Detaljer som ikke skal logges";
    if (feil === "nettverksfeil") {
      fetchMock.mockRejectedValueOnce(new Error(detaljer));
    } else {
      fetchMock.mockResolvedValueOnce(new Response(detaljer, { status: 503 }));
    }

    await teamLogs.error(new Error("Simulert SAF-feil"));
    expect(logger.warn).toHaveBeenCalledExactlyOnceWith("Klarte ikke sende til Team Logs");
  });
});
