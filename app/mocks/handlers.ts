import { HttpResponse, http, passthrough } from "msw";
import { getEnv } from "~/utils/env.utils";
import { arbeidssøkerPerioderResponse } from "./responses/arbeidssøkerPerioderResponse";
import { søknaderResponse } from "./responses/søknaderResponse";

export const handlers = [
  http.get(`${getEnv("DP_SOKNAD_ORKESTRATOR_URL")}/soknad/mine-soknader`, () => {
    return HttpResponse.json(søknaderResponse);
  }),

  http.get(`${getEnv("OKONOMI_KONTOREGISTER_URL")}/api/borger/v1/hent-aktiv-konto`, () => {
    return HttpResponse.json({
      kontonummer: "12345678901",
    });
  }),

  http.get(`${getEnv("PAW_ARBEIDSSOEKERREGISTERET_URL")}/api/v1/arbeidssoekerperioder`, () => {
    return HttpResponse.json(arbeidssøkerPerioderResponse);
  }),

  http.get(`${getEnv("DP_INNSYN_URL")}/aktiv-dagpenger`, () => {
    return HttpResponse.json({ harAktivDagpengerett: false });
  }),

  http.get(`${getEnv("DP_INNSYN_URL")}/beregninger`, () => {
    return HttpResponse.json({
      fraOgMedDagpengerPeriode: "2026-06-01",
      tilOgMedDagpengerPeriode: null,
      sats: 1000,
      utbetaltBeløp: 10000,
      gjenståendeDager: 104,
    });
  }),

  http.get("https://rt6o382n.apicdn.sanity.io/*", () => {
    return passthrough();
  }),

  http.get("https://dagpenger-unleash-api.nav.cloud.nais.io/*", () => {
    return passthrough();
  }),

  http.post("https://dagpenger-unleash-api.nav.cloud.nais.io/*", () => {
    return passthrough();
  }),

  http.get("https://dekoratoren.ekstern.dev.nav.no/*", () => {
    return passthrough();
  }),

  http.post(`${getEnv("SAF_URL")}/graphql`, () => {
    return passthrough();
  }),

  http.post(getEnv("TEAM_LOGS_URL"), async () => {
    return passthrough();
  }),
];
