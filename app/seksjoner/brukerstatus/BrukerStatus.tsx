import { Alert, InlineMessage } from "@navikt/ds-react";
import type { ReactNode } from "react";
import { DagpengerettStatuskort } from "./DagpengerettStatuskort";
import { harAktivDagpengerRett } from "./brukerstatus.utils";
import { FremhevetFullførtSøknad } from "./FremhevetFullførtSøknad";
import { FullforteSoknad, PaabegynteSoknad } from "./SoknadKort";
import { useSanity } from "~/hooks/useSanity";
import {
  erSisteSøknadInnenforUker,
  hentSisteSøknad,
} from "~/utils/søknad.utils";

import { useTypedRouteLoaderData } from "~/hooks/useTypedRouteLoaderData";
import styles from "./BrukerStatus.module.css";

export function BrukerStatus() {
  const { getAppText } = useSanity();
  const { soknader, aktivDagpengerett } = useTypedRouteLoaderData("root");

  if (harAktivDagpengerRett(aktivDagpengerett)) {
    return (
      <>
        {soknader.status === "success" && soknader.data.påbegyntesøknad && (
          <PaabegynteSoknad soknad={soknader.data.påbegyntesøknad} />
        )}
        <DagpengerettStatuskort />
        {soknader.status === "error" && (
          <InlineMessage status="error">
            {getAppText("feil-melding.klarte-ikke-hente-fullforte-soknader")}
          </InlineMessage>
        )}
      </>
    );
  }

  if (soknader.status === "error") {
    return (
      <Alert variant="error">
        {getAppText("feil-melding.klarte-ikke-hente-fullforte-soknader")}
      </Alert>
    );
  }

  const { fullførteSøknader, påbegyntesøknad } = soknader.data;
  const harIngenSøknad = fullførteSøknader.length === 0 && !påbegyntesøknad;

  if (harIngenSøknad) {
    return null;
  }

  const estimertSaksbehandlingstidUker = 6;
  const sisteSøknad = hentSisteSøknad(fullførteSøknader);
  const sisteSøknadErInnenforSaksbehandlingstid = erSisteSøknadInnenforUker(
    sisteSøknad,
    estimertSaksbehandlingstidUker + 2
  );
  const harIkkeVedtak = sisteSøknad?.søknadVedtak === null;
  const fremheveSøknad = sisteSøknadErInnenforSaksbehandlingstid && harIkkeVedtak;
  const øvrigeSøknader = påbegyntesøknad ? fullførteSøknader : fullførteSøknader.slice(1);

  let hovedkort: ReactNode = null;
  if (påbegyntesøknad) {
    hovedkort = <PaabegynteSoknad soknad={påbegyntesøknad} />;
  } else if (sisteSøknad && fremheveSøknad) {
    hovedkort = (
      <FremhevetFullførtSøknad
        søknad={sisteSøknad}
        estimertSaksbehandlingstid={estimertSaksbehandlingstidUker}
      />
    );
  } else if (sisteSøknad) {
    hovedkort = <FullforteSoknad soknad={sisteSøknad} />;
  }

  return (
    <>
      {hovedkort}
      {øvrigeSøknader.length > 0 && (
        <ul className={styles.soknadList}>
          {øvrigeSøknader.map((soknad) => (
            <li key={soknad.søknadId}>
              <FullforteSoknad soknad={soknad} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
