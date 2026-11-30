import type { INetworkResponse } from "~/models/networkResponse";
import { getDPInnsynOboToken } from "~/utils/auth.utils.server";
import { getEnv } from "~/utils/env.utils";
import { logger } from "~/utils/logger.utils";

export interface Beregninger {
  fraOgMedDagpengerPeriode: string;
  tilOgMedDagpengerPeriode: string | null;
  sats: number;
  utbetaltBeløp: number;
  gjenståendeDager: number;
}

export async function hentBeregninger(
  request: Request
): Promise<INetworkResponse<Beregninger | null>> {
  try {
    const token = await getDPInnsynOboToken(request);
    const response = await fetch(`${getEnv("DP_INNSYN_URL")}/beregninger`, {
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(3_000),
    });

    if (response.status === 204) {
      logger.info("Ingen beregningsdata tilgjengelig fra dp-innsyn");
      return { status: "success", data: null };
    }

    if (!response.ok) {
      logger.error({
        message: "Feil ved henting av beregninger",
        statusCode: response.status,
      });
      return {
        status: "error",
        error: {
          statusCode: response.status,
          statusText: "Klarte ikke hente beregninger",
        },
      };
    }

    const data: Beregninger = await response.json();
    return { status: "success", data };
  } catch (error: unknown) {
    logger.error({
      message: "Feil ved henting av beregninger",
      errorType: error instanceof Error ? error.name : "Ukjent feil",
    });
    return {
      status: "error",
      error: {
        statusCode: 500,
        statusText: "Klarte ikke hente beregninger",
      },
    };
  }
}
