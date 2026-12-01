import { createElement } from "react";
import { renderToReadableStream, renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { DagpengerettStatuskort } from "./DagpengerettStatuskort";
import { UxsignalsWidget } from "~/components/UxsignalsWidget";
import type { ISoknad } from "~/models/hentSøknader.server";
import type { RootLoaderType } from "~/root";
import { BrukerStatus } from "./BrukerStatus";

let loaderData: Pick<RootLoaderType, "soknader" | "aktivDagpengerett" | "beregninger">;

vi.mock("~/hooks/useTypedRouteLoaderData", () => ({
  useTypedRouteLoaderData: () => loaderData,
}));

vi.mock("~/hooks/useSanity", () => ({
  useSanity: () => ({
    getAppText: (key: string) => key,
    getLink: () => ({ linkUrl: "https://www.nav.no/dokument", linkText: "Send dokument" }),
    getSetting: () => "undersokelse",
  }),
}));

const søknad: ISoknad = {
  søknadId: "nyeste",
  tittel: "Søknad om dagpenger",
  innsendtTimestamp: "2026-07-01T10:00:00Z",
  oppdatertTidspunkt: "2026-07-01T10:00:00Z",
  status: "INNSENDT",
  søknadVedtak: null,
  manglendeDokumentasjonskrav: [],
};

beforeEach(() => {
  vi.stubEnv("IS_LOCALHOST", "false");
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-07-02T10:00:00Z"));
  loaderData = {
    aktivDagpengerett: { status: "success", data: false },
    beregninger: Promise.resolve({ status: "success", data: null }),
    soknader: {
      status: "success",
      data: { fullførteSøknader: [søknad], påbegyntesøknad: null },
    },
  };
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

async function renderRettighetskort() {
  const stream = await renderToReadableStream(createElement(DagpengerettStatuskort));
  await stream.allReady;
  return new Response(stream).text();
}

test.each(["true", "false"])("viser undersøkelser bare utenfor localhost (IS_LOCALHOST=%s)", (localhost) => {
  vi.stubEnv("IS_LOCALHOST", localhost);
  vi.stubEnv("UXSIGNALS_ENABLED", "enabled");

  const søknadHtml = renderToStaticMarkup(createElement(BrukerStatus));
  const rettighetHtml = renderToStaticMarkup(createElement(DagpengerettStatuskort));
  const uxsignalsHtml = renderToStaticMarkup(createElement(UxsignalsWidget));

  if (localhost === "true") {
    expect(søknadHtml).not.toContain("skyra-survey");
    expect(rettighetHtml).not.toContain("skyra-survey");
    expect(uxsignalsHtml).toBe("");
  } else {
    expect(søknadHtml).toContain("skyra-survey");
    expect(rettighetHtml).toContain("skyra-survey");
    expect(uxsignalsHtml).toContain('data-uxsignals-embed="undersokelse"');
  }
  expect(søknadHtml).toContain("Søknad om dagpenger");
  expect(rettighetHtml).toContain("Innvilget dagpenger");
});

test("viser søknadstittel som h2 uten en ekstra seksjonsoverskrift", () => {
  const html = renderToStaticMarkup(createElement(BrukerStatus));

  expect(html).not.toContain("seksjon.mine-soknader.seksjonsbeskrivelse");
  expect(html).toMatch(/<h2[^>]*>Søknad om dagpenger<\/h2>/);
});

test.each([
  { status: "success", data: false },
  { status: "error", error: { statusCode: 500, statusText: "Kunne ikke hente dagpengerett" } },
] as const)("viser én søknad uten liste når aktiv rett ikke er bekreftet ($status)", (respons) => {
  loaderData.aktivDagpengerett = respons;

  const html = renderToStaticMarkup(createElement(BrukerStatus));

  expect(html).toContain("Søknad om dagpenger");
  expect(html).not.toContain("<ul");
});

test("beholder påbegynt søknad og skjuler innsendte søknader ved aktiv dagpengerett", () => {
  loaderData.aktivDagpengerett = { status: "success", data: true };
  loaderData.soknader = {
    status: "success",
    data: {
      påbegyntesøknad: {
        ...søknad,
        søknadId: "påbegynt",
        tittel: "Påbegynt søknad",
        status: "PÅBEGYNT",
      },
      fullførteSøknader: [søknad, { ...søknad, søknadId: "eldre" }],
    },
  };

  const html = renderToStaticMarkup(createElement(BrukerStatus));
  expect(html).toContain("Innvilget dagpenger");
  expect(html).toContain("Påbegynt søknad");
  expect(html.indexOf("Påbegynt søknad")).toBeLessThan(html.indexOf("Innvilget dagpenger"));
  expect(html).not.toContain("Søknad om dagpenger");
  expect(html).not.toContain("<ul");
});

test("skjuler innsendte søknader ved aktiv dagpengerett uten påbegynt søknad", () => {
  loaderData.aktivDagpengerett = { status: "success", data: true };

  const html = renderToStaticMarkup(createElement(BrukerStatus));
  expect(html).toContain("Innvilget dagpenger");
  expect(html).not.toContain("Søknad om dagpenger");
});

test("viser søknadsfeil under bekreftet aktiv dagpengerett", () => {
  loaderData.aktivDagpengerett = { status: "success", data: true };
  loaderData.soknader = {
    status: "error",
    error: { statusCode: 500, statusText: "Kunne ikke hente søknader" },
  };

  const html = renderToStaticMarkup(createElement(BrukerStatus));
  expect(html).toContain("Innvilget dagpenger");
  expect(html).toContain("feil-melding.klarte-ikke-hente-fullforte-soknader");
  expect(html.indexOf("Innvilget dagpenger")).toBeLessThan(
    html.indexOf("feil-melding.klarte-ikke-hente-fullforte-soknader")
  );
});

test.each([false, true])("viser hovedkortet før listen med øvrige søknader ved påbegynt søknad %s", (harPåbegynt) => {
  loaderData.soknader = {
    status: "success",
    data: {
      påbegyntesøknad: harPåbegynt
        ? { ...søknad, søknadId: "påbegynt", tittel: "Påbegynt søknad", status: "PÅBEGYNT" }
        : null,
      fullførteSøknader: [
        søknad,
        { ...søknad, søknadId: "eldre", tittel: "Eldre søknad" },
      ],
    },
  };

  const html = renderToStaticMarkup(createElement(BrukerStatus));
  const listeStart = html.indexOf("<ul");

  expect(listeStart).toBeGreaterThan(-1);
  expect(html.indexOf(harPåbegynt ? "Påbegynt søknad" : "Søknad om dagpenger")).toBeLessThan(listeStart);
  expect(html.indexOf("Eldre søknad")).toBeGreaterThan(listeStart);
  expect(html.match(/>Søknad om dagpenger<\/h2>/g)).toHaveLength(1);
  expect(html).not.toContain("<nav");
  if (harPåbegynt) {
    expect(html.indexOf("Søknad om dagpenger")).toBeGreaterThan(listeStart);
  }
});

test("skjuler søknadsvisningen uten søknader og viser hentefeil", () => {
  loaderData.soknader = {
    status: "success",
    data: { fullførteSøknader: [], påbegyntesøknad: null },
  };
  expect(renderToStaticMarkup(createElement(BrukerStatus))).toBe("");

  loaderData.soknader = {
    status: "error",
    error: { statusCode: 500, statusText: "Kunne ikke hente søknader" },
  };
  expect(renderToStaticMarkup(createElement(BrukerStatus))).toContain(
    "feil-melding.klarte-ikke-hente-fullforte-soknader"
  );
});

test("viser Mangler innsending uten beregnet dokumentasjonsfrist og beholder svartid og undersøkelse", () => {
  loaderData.soknader = {
    status: "success",
    data: {
      påbegyntesøknad: null,
      fullførteSøknader: [{
        ...søknad,
        manglendeDokumentasjonskrav: [
          JSON.stringify({ id: "arbeidsavtale", tittel: "Arbeidsavtale" }),
        ],
      }],
    },
  };

  const html = renderToStaticMarkup(createElement(BrukerStatus));

  expect(html).toContain("Mangler innsending");
  expect(html).not.toContain("Frist");
  expect(html).not.toContain("15. juli 2026");
  expect(html).toContain("Saksbehandlingstiden er for tiden 6 uker");
  expect(html).toContain("12. august 2026");
  expect(html).toContain("19. august 2026");
  expect(html).toContain('slug="arbeids-og-velferdsetaten-nav/mine-dagpenger-status-i-sak"');
  expect(html).not.toContain("<nav");
});

test("viser bekreftet innvilget status uten felter vi mangler data til og beholder undersøkelsen", async () => {
  const html = await renderRettighetskort();

  expect(html).toMatch(/<h2[^>]*>Din dagpengerett<\/h2>/);
  expect(html).toMatch(/<dt[^>]*>Status<\/dt>/);
  expect(html).toMatch(/<dd[^>]*>Innvilget dagpenger<\/dd>/);
  expect(html).not.toContain("Innvilget fra");
  expect(html).not.toContain("Gjenstående tid");
  expect(html).not.toContain("Sist oppdatert");
  expect(html).not.toContain("Når du har rett til dagpenger");
  expect(html).toContain('slug="arbeids-og-velferdsetaten-nav/mine-dagpenger-status-i-sak-copy"');
});

test.each([
  { dager: 104, tekst: "20 uker og 4 dager" },
  { dager: 10, tekst: "2 uker" },
  { dager: 6, tekst: "1 uke og 1 dag" },
  { dager: 5, tekst: "1 uke" },
  { dager: 4, tekst: "4 dager" },
  { dager: 1, tekst: "1 dag" },
  { dager: 0, tekst: "0 dager" },
])("viser innvilget fra og $tekst fra beregningene", async ({ dager, tekst }) => {
  loaderData.beregninger = Promise.resolve({
    status: "success",
    data: {
      fraOgMedDagpengerPeriode: "2026-06-01",
      tilOgMedDagpengerPeriode: null,
      sats: 1000,
      utbetaltBeløp: 10000,
      gjenståendeDager: dager,
    },
  });

  const html = await renderRettighetskort();

  expect(html).toContain("Innvilget fra");
  expect(html).toContain("1. juni 2026");
  expect(html).toContain("Gjenstående tid");
  expect(html).toContain(`>${tekst}</dd>`);
  expect(html).not.toContain("Sist oppdatert");
});

test("beholder innvilget status uten beregningsfelter når henting feiler", async () => {
  loaderData.beregninger = Promise.resolve({
    status: "error",
    error: { statusCode: 500, statusText: "Klarte ikke hente beregninger" },
  });

  const html = await renderRettighetskort();

  expect(html).toContain("Innvilget dagpenger");
  expect(html).not.toContain("Innvilget fra");
  expect(html).not.toContain("Gjenstående tid");
  expect(html).not.toContain("0 dager");
});

test("strømmer bekreftet status før beregningsopplysningene er klare", async () => {
  let resolve!: (value: Awaited<RootLoaderType["beregninger"]>) => void;
  loaderData.beregninger = new Promise((resolvePromise) => {
    resolve = resolvePromise;
  });

  const stream = await renderToReadableStream(createElement(DagpengerettStatuskort));
  const reader = stream.getReader();
  const decoder = new TextDecoder();
  const førsteDel = await reader.read();
  const førsteHtml = decoder.decode(førsteDel.value);

  expect(førsteHtml).toContain("Din dagpengerett");
  expect(førsteHtml).toContain("Innvilget dagpenger");
  expect(førsteHtml).not.toContain("Gjenstående tid");

  resolve({
    status: "success",
    data: {
      fraOgMedDagpengerPeriode: "2026-06-01",
      tilOgMedDagpengerPeriode: null,
      sats: 1000,
      utbetaltBeløp: 10000,
      gjenståendeDager: 104,
    },
  });

  let restenAvHtml = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    restenAvHtml += decoder.decode(value, { stream: true });
  }

  expect(restenAvHtml).toContain("Gjenstående tid");
  expect(restenAvHtml).toContain("20 uker og 4 dager");
});

test("beholder bekreftet status og viser feil hvis beregningsstrømmen avvises", async () => {
  let reject!: (reason: Error) => void;
  loaderData.beregninger = new Promise((_resolve, rejectPromise) => {
    reject = rejectPromise;
  });

  const stream = await renderToReadableStream(createElement(DagpengerettStatuskort));
  reject(new Error("Strømmen ble avbrutt"));
  await stream.allReady;
  const html = await new Response(stream).text();

  expect(html).toContain("Innvilget dagpenger");
  expect(html).toContain("Kunne ikke hente beregningsopplysninger");
  expect(html).toContain('role="alert"');
});

test.each(["INNSENDT", "JOURNALFØRT"])(
  "viser Process bare før 8-ukersgrensen for %s uten vedtak",
  (status) => {
    for (const { dato, visProcess } of [
      { dato: "2026-05-07T10:00:00.001Z", visProcess: true },
      { dato: "2026-05-07T10:00:00.000Z", visProcess: false },
      { dato: "2026-05-07T09:59:59.999Z", visProcess: false },
    ]) {
      loaderData.soknader = {
        status: "success",
        data: {
          påbegyntesøknad: null,
          fullførteSøknader: [{ ...søknad, status, innsendtTimestamp: dato }],
        },
      };

      const html = renderToStaticMarkup(createElement(BrukerStatus));

      expect(html).toContain("Søknad om dagpenger");
      expect(html.includes("Venter på ledig saksbehandler")).toBe(visProcess);
    }
  }
);

test("viser vanlig søknadskort når søknaden har vedtak selv om den er under 8 uker", () => {
  loaderData.soknader = {
    status: "success",
    data: {
      påbegyntesøknad: null,
      fullførteSøknader: [{ ...søknad, søknadVedtak: "vedtak" }],
    },
  };

  const html = renderToStaticMarkup(createElement(BrukerStatus));

  expect(html).toContain("Søknad om dagpenger");
  expect(html).not.toContain("Venter på ledig saksbehandler");
});
