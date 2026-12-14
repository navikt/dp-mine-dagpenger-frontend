import { getEnv } from "~/utils/env.utils";
import { logger } from "~/utils/logger.utils";

export async function loggTilTeamLogs(error: unknown): Promise<void> {
  const metadata = {
    google_cloud_project: process.env.GOOGLE_CLOUD_PROJECT,
    nais_namespace_name: process.env.NAIS_NAMESPACE,
    nais_pod_name: process.env.NAIS_POD_NAME,
    nais_container_name: process.env.NAIS_APP_NAME,
  };

  if (!Object.values(metadata).every(Boolean)) {
    logger.warn("Kan ikke sende til Team Logs: mangler Nais-metadata");
    return;
  }

  const feilmelding = error instanceof Error ? error.message : String(error);

  try {
    const response = await fetch(getEnv("TEAM_LOGS_URL"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...metadata,
        level: "ERROR",
        message: feilmelding,
      }),
    });

    if (!response.ok) {
      logger.warn("Klarte ikke sende til Team Logs");
    }
  } catch {
    logger.warn("Klarte ikke sende til Team Logs");
  }
}
