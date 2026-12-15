import { getEnv } from "~/utils/env.utils";
import { logger } from "~/utils/logger.utils";

type Nivå = "ERROR" | "WARNING" | "INFO";

async function LoggTilTeamLogs(level: Nivå, melding: unknown): Promise<void> {
  if (getEnv("APP_ENV") === "IS_LOCALHOST") return;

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

  const message = melding instanceof Error ? melding.message : String(melding);

  try {
    const response = await fetch(getEnv("TEAM_LOGS_URL"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...metadata,
        level,
        message,
      }),
    });

    if (!response.ok) {
      logger.warn("Klarte ikke sende til Team Logs");
    }
  } catch {
    logger.warn("Klarte ikke sende til Team Logs");
  }
}

export const teamLogs = {
  error: (melding: unknown) => LoggTilTeamLogs("ERROR", melding),
  warn: (melding: unknown) => LoggTilTeamLogs("WARNING", melding),
  info: (melding: unknown) => LoggTilTeamLogs("INFO", melding),
};
