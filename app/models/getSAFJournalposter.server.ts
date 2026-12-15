import { parseIdportenToken } from "@navikt/oasis";
import { GraphQLClient } from "graphql-request";
import { getSAFToken } from "~/utils/auth.utils.server";
import { getEnv } from "~/utils/env.utils";
import {
  berikAvsenderEllerMottaker,
  berikBrukerDokumentTilgang,
  berikDokumentMedType,
  graphqlQuery,
  type IJournalpost,
  settDokumentdatoer,
} from "~/utils/safJournalposter.utils";
import { type INetworkResponse } from "./networkResponse";
import { logger } from "~/utils/logger.utils";
import { teamLogs } from "./loggTilTeamLogs.server";

export async function getSAFJournalposter(
  request: Request
): Promise<INetworkResponse<IJournalpost[]>> {
  const onBehalfOfToken = await getSAFToken(request);

  const parsedToken = parseIdportenToken(onBehalfOfToken);

  if (!parsedToken.ok) {
    logger.error("Klarte ikke hente parseIdportenToken");
    throw Error("Klarte ikke hente parseIdportenToken");
  }

  const fnr = parsedToken.pid;
  const url = `${getEnv("SAF_URL")}/graphql`;

  const client = new GraphQLClient(url, {
    headers: {
      Authorization: `Bearer ${onBehalfOfToken}`,
      "Nav-User-Id": fnr,
      "Nav-Consumer-Id": "dp-mine-dagpenger-frontend",
    },
  });

  try {
    const response = await client.request(graphqlQuery, { fnr });

    const journalposterResponse = response.dokumentoversiktSelvbetjening
      .journalposter as IJournalpost[];

    const journalposter = journalposterResponse
      .map(settDokumentdatoer)
      .map((journalpost: IJournalpost) => berikAvsenderEllerMottaker(journalpost, fnr))
      .map(({ journalpostId, dokumenter, ...rest }): IJournalpost => {
        return {
          journalpostId,
          dokumenter: dokumenter?.map(berikDokumentMedType).map(berikBrukerDokumentTilgang),
          ...rest,
        };
      });

    if (getEnv("APP_ENV") !== "development") {
      teamLogs.info("Hentet journalposter fra SAF");
    }

    return {
      status: "success",
      data: journalposter,
    };
  } catch (error: unknown) {
    if (getEnv("APP_ENV") !== "development") {
      teamLogs.error(error);
    }

    return {
      status: "error",
      error: {
        statusCode: 500,
        statusText: "Feilet ved henting av journalposter",
      },
    };
  }
}
