import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import type { RootLoaderType } from "~/root";
import { type IJournalpost, settDokumentdatoer } from "~/utils/safJournalposter.utils";
import { Dokumentasjon } from "./Dokumentasjon";

let journalposter: RootLoaderType["journalposter"];

vi.mock("~/hooks/useTypedRouteLoaderData", () => ({
  useTypedRouteLoaderData: () => ({ journalposter }),
}));

vi.mock("~/hooks/useSanity", () => ({
  useSanity: () => ({
    getAppText: (key: string) => {
      const tekster: Record<string, string> = {
        "journalpost.seksjonstittel": "Dokumenter",
        "journalpost.vis-alle-dokumenter": "Vis alle dokumenter",
        "journalpost.dokument-uten-tittel": "Dokument uten tittel",
      };
      return tekster[key] || key;
    },
    getRichText: () => [],
  }),
}));

function lagJournalpost(id: string, overrides: Partial<IJournalpost> = {}): IJournalpost {
  const journalposttype = overrides.journalposttype ?? "U";

  return {
    journalpostId: id,
    journalposttype,
    tema: "DAG",
    tittel: `Dokument ${id}`,
    datoEkspedert: journalposttype === "U" ? "2023-09-12" : undefined,
    brukerErAvsenderEllerMottaker: true,
    dokumenter: [{
      dokumentInfoId: `dokument-${id}`,
      tittel: `Dokument ${id}`,
      type: "Hoved",
      brukerHarTilgang: true,
    }],
    ...overrides,
  };
}

beforeEach(() => {
  vi.stubEnv("BASE_PATH", "/arbeid/dagpenger/mine-dagpenger/");
  journalposter = { status: "success", data: [lagJournalpost("1"), lagJournalpost("2")] };
});

afterEach(() => {
  vi.unstubAllEnvs();
});

function renderDokumenter() {
  return renderToStaticMarkup(createElement(Dokumentasjon));
}

test.each([6, 8])("viser fem dokumentkort og Vis alle-knappen når det er %i dokumenter", (antall) => {
  journalposter = {
    status: "success",
    data: Array.from({ length: antall }, (_, index) => lagJournalpost(String(index + 1))),
  };

  const html = renderDokumenter();

  expect(html).toMatch(/<h2[^>]*>Dokumenter<\/h2>/);
  expect(html.match(/<article\b/g)).toHaveLength(5);
  expect(html).toContain("Dokument 1");
  expect(html).toContain("Dokument 5");
  expect(html).not.toContain("Dokument 6");
  expect(html).toContain("Vis alle dokumenter");
  expect(html).toContain(`(${antall})`);
  expect(html).toContain('aria-controls="dokumentliste-innhold"');
  expect(html).not.toContain("journalpost.seksjonssbeskrivelse");
});

test.each([1, 2, 5])("viser alle kort uten Vis alle-knappen når det er %i dokumenter", (antall) => {
  journalposter = {
    status: "success",
    data: Array.from({ length: antall }, (_, index) => lagJournalpost(String(index + 1))),
  };

  const html = renderDokumenter();

  expect(html.match(/<article\b/g)).toHaveLength(antall);
  expect(html).not.toContain("Vis alle dokumenter");
});

test("filtrerer meldekort fra journalpost- og hoveddokumenttittel før visning og telling", () => {
  const hoveddokumentMeldekort = lagJournalpost("meldekort-3");
  hoveddokumentMeldekort.dokumenter[0].tittel = "Tidligere meldekort";
  journalposter = {
    status: "success",
    data: [
      lagJournalpost("meldekort-1", { tittel: "Meldekort for uke 40–41" }),
      lagJournalpost("1"),
      lagJournalpost("meldekort-2", { tittel: "Innsendt MELDEKORT" }),
      hoveddokumentMeldekort,
      lagJournalpost("2"),
      lagJournalpost("3"),
    ],
  };

  const html = renderDokumenter();

  expect(html.match(/<article\b/g)).toHaveLength(3);
  expect(html).toContain("Dokument 1");
  expect(html).toContain("Dokument 2");
  expect(html).toContain("Dokument 3");
  expect(html).not.toContain("/api/hent-dokument/meldekort-");
  expect(html).not.toContain("Vis alle dokumenter");
});

test("beholder dokumenter der bare et vedlegg har meldekort i tittelen", () => {
  const journalpost = lagJournalpost("1");
  journalpost.dokumenter.push({
    dokumentInfoId: "vedlegg",
    tittel: "Meldekort",
    type: "Vedlegg",
    brukerHarTilgang: true,
  });
  journalposter = { status: "success", data: [journalpost] };

  expect(renderDokumenter()).toContain("/api/hent-dokument/1/dokument-1");
});

test("skjuler seksjonen når alle dokumentene er meldekort", () => {
  journalposter = {
    status: "success",
    data: [lagJournalpost("1", { tittel: "Meldekort" })],
  };

  expect(renderDokumenter()).toBe("");
});

test("viser full dato og riktig avsender under lenkene som åpner PDF i ny fane", () => {
  journalposter = {
    status: "success",
    data: [
      lagJournalpost("1", { journalposttype: "U", datoEkspedert: "2023-09-12" }),
      lagJournalpost("2", { journalposttype: "I", datoMottatt: "2023-08-01" }),
    ],
  };

  const html = renderDokumenter();

  expect(html).toContain("12. september 2023");
  expect(html).toContain("Sendt av NAV til deg");
  expect(html).toContain("1. august 2023");
  expect(html).toContain("Sendt av deg til NAV");
  expect(html).toContain('href="/arbeid/dagpenger/mine-dagpenger/api/hent-dokument/1/dokument-1"');
  expect(html).toContain('target="_blank"');
  expect(html).toContain('rel="noopener noreferrer"');
  expect(html).toContain('aria-label="Dokument 1 (åpnes i ny fane)"');
  expect(html.indexOf("Dokument 1")).toBeLessThan(html.indexOf("12. september 2023"));
  expect(html).not.toContain(">Vedlegg<");
});

test.each([
  ["I", "DATO_REGISTRERT"],
  ["U", "DATO_EKSPEDERT"],
] as const)(
  "viser valgt SAF-dato fremfor opprettelsesdato for journalposttype %s",
  (journalposttype, datotype) => {
    journalposter = {
      status: "success",
      data: [
        settDokumentdatoer(lagJournalpost("1", {
          journalposttype,
          relevanteDatoer: [
            { datotype: "DATO_OPPRETTET", dato: "2023-11-30T09:00:00" },
            { datotype, dato: "2023-11-04T09:00:00" },
          ],
        })),
      ],
    };

    const html = renderDokumenter();

    expect(html).toContain('<time dateTime="2023-11-04T09:00:00">4. november 2023</time>');
    expect(html).not.toContain("30. november 2023");
    expect(html).not.toContain("2023-11-30");
  }
);

test.each(["I", "U"] as const)(
  "viser ikke opprettelsesdato som reserve når dokumentdatoen mangler for journalposttype %s",
  (journalposttype) => {
    journalposter = {
      status: "success",
      data: [
        settDokumentdatoer(lagJournalpost("1", {
          journalposttype,
          relevanteDatoer: [
            null,
            { datotype: "DATO_OPPRETTET", dato: "2023-11-30T09:00:00" },
          ],
        })),
      ],
    };

    const html = renderDokumenter();

    expect(html).not.toContain("<time");
    expect(html).not.toContain(" — ");
    expect(html).toContain(journalposttype === "I" ? "Sendt av deg til NAV" : "Sendt av NAV til deg");
  }
);

test("viser vedlegg som egne lenker under metadata uten de gamle dokumentknappene", () => {
  const journalpost = lagJournalpost("1");
  journalpost.dokumenter.push({
    dokumentInfoId: "vedlegg",
    tittel: "Arbeidsavtale",
    type: "Vedlegg",
    brukerHarTilgang: true,
  });
  journalposter = { status: "success", data: [journalpost] };

  const html = renderDokumenter();

  expect(html).toContain(">Vedlegg<");
  expect(html).toContain("Arbeidsavtale");
  expect(html).toContain('href="/arbeid/dagpenger/mine-dagpenger/api/hent-dokument/1/vedlegg"');
  expect(html).toContain('aria-label="Arbeidsavtale (åpnes i ny fane)"');
  expect(html.match(/target="_blank"/g)).toHaveLength(2);
  expect(html.match(/rel="noopener noreferrer"/g)).toHaveLength(2);
  expect(html.indexOf("Arbeidsavtale")).toBeGreaterThan(html.indexOf("12. september 2023"));
  expect(html).not.toContain("journalpost.vis-veglegg");
  expect(html).not.toContain("dokumenter.last-ned-pdf");
  expect(html).not.toContain("dokumenter.forhaandvisning");
});

test("vurderer tilgang for hvert vedlegg uavhengig av hoveddokumentet", () => {
  const journalpost = lagJournalpost("1");
  journalpost.dokumenter[0].brukerHarTilgang = false;
  journalpost.dokumenter.push(
    {
      dokumentInfoId: "tilgjengelig",
      tittel: null,
      type: "Vedlegg",
      brukerHarTilgang: true,
    },
    {
      dokumentInfoId: "utilgjengelig",
      tittel: "Oppsigelse",
      type: "Vedlegg",
      brukerHarTilgang: false,
    }
  );
  journalposter = { status: "success", data: [journalpost] };

  const html = renderDokumenter();

  expect(html).toContain('href="/arbeid/dagpenger/mine-dagpenger/api/hent-dokument/1/tilgjengelig"');
  expect(html).toContain('aria-label="Dokument uten tittel (åpnes i ny fane)"');
  expect(html).toContain("Oppsigelse");
  expect(html).not.toContain("/api/hent-dokument/1/utilgjengelig");
  expect(html).not.toContain("/api/hent-dokument/1/dokument-1");
  expect(html.match(/skjult-dokument\.kan-ikke-vises/g)).toHaveLength(2);
});

test("beholder forklaringen og viser ingen dokumentlenke når brukeren mangler tilgang", () => {
  const journalpost = lagJournalpost("1");
  journalpost.dokumenter[0].brukerHarTilgang = false;
  journalposter = { status: "success", data: [journalpost] };

  const html = renderDokumenter();

  expect(html).toContain("Dokument 1");
  expect(html).toContain("skjult-dokument.kan-ikke-vises");
  expect(html).not.toContain("/api/hent-dokument/");
});

test("skjuler seksjonen når det ikke finnes dokumenter", () => {
  journalposter = { status: "success", data: [] };
  expect(renderDokumenter()).toBe("");
});

test("beholder resten av listen og viser forklaringen når en journalpost mangler hoveddokument", () => {
  journalposter = {
    status: "success",
    data: [
      lagJournalpost("1"),
      lagJournalpost("2", { tittel: "Vedtak uten dokument", dokumenter: [] }),
    ],
  };

  const html = renderDokumenter();

  expect(html.match(/<article\b/g)).toHaveLength(2);
  expect(html).toContain("Dokument 1");
  expect(html).toContain("Vedtak uten dokument");
  expect(html).toContain("skjult-dokument.kan-ikke-vises");
  expect(html).not.toContain("/api/hent-dokument/2/");
});

test("beholder feilmeldingen når dokumentene ikke kan hentes", () => {
  journalposter = {
    status: "error",
    error: { statusCode: 500, statusText: "Kunne ikke hente dokumenter" },
  };

  expect(renderDokumenter()).toContain("journalpost.feil-ved-henting-av-dokumenter");
});
