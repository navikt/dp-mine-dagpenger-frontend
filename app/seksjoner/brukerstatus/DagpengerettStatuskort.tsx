import { BodyShort, Box, Heading, HGrid, InlineMessage } from "@navikt/ds-react";
import { Suspense } from "react";
import { Await } from "react-router";
import { useTypedRouteLoaderData } from "~/hooks/useTypedRouteLoaderData";
import type { Beregninger } from "~/models/hentBeregninger.server";
import { formaterDato } from "~/utils/dato.utils";
import { getEnv } from "~/utils/env.utils";
import { formaterGjenståendeTid } from "./brukerstatus.utils";
import styles from "./DagpengerettStatuskort.module.css";

export function DagpengerettStatuskort() {
  const { beregninger } = useTypedRouteLoaderData("root");

  return (
    <>
      <Box background="success-soft" padding="space-20" borderRadius="12">
        <Heading level="2" size="small" spacing>
          Din dagpengerett
        </Heading>
        <Suspense fallback={<DagpengerettDetaljer beregningsdata={null} />}>
          <Await
            resolve={beregninger}
            errorElement={
              <>
                <DagpengerettDetaljer beregningsdata={null} />
                <InlineMessage status="error" role="alert">
                  Kunne ikke hente beregningsopplysninger. Prøv igjen senere.
                </InlineMessage>
              </>
            }
          >
            {(resultat) => (
              <DagpengerettDetaljer
                beregningsdata={resultat.status === "success" ? resultat.data : null}
              />
            )}
          </Await>
        </Suspense>
      </Box>
      {getEnv("IS_LOCALHOST") !== "true" && (
        <skyra-survey
          slug="arbeids-og-velferdsetaten-nav/mine-dagpenger-status-i-sak-copy"
          className={styles.skyra}
        />
      )}
    </>
  );
}

function DagpengerettDetaljer({ beregningsdata }: { beregningsdata: Beregninger | null }) {
  return (
    <HGrid as="dl" columns={{ xs: 1, sm: 2 }} gap="space-24" className={styles.status}>
      <div>
        <BodyShort as="dt" size="small">
          Status
        </BodyShort>
        <BodyShort as="dd" weight="semibold" className={styles.statusverdi}>
          Innvilget dagpenger
        </BodyShort>
      </div>
      {beregningsdata && (
        <>
          <div>
            <BodyShort as="dt" size="small">
              Innvilget fra
            </BodyShort>
            <BodyShort as="dd" weight="semibold" className={styles.statusverdi}>
              {formaterDato(beregningsdata.fraOgMedDagpengerPeriode)}
            </BodyShort>
          </div>
          <div>
            <BodyShort as="dt" size="small">
              Gjenstående tid
            </BodyShort>
            <BodyShort as="dd" weight="semibold" className={styles.statusverdi}>
              {formaterGjenståendeTid(beregningsdata.gjenståendeDager)}
            </BodyShort>
          </div>
        </>
      )}
    </HGrid>
  );
}
