import { useEffect } from "react";
import { Heading } from "@navikt/ds-react";
import { UtbetalingOgKontonummer } from "~/components/utbetaling-og-kontonummer/UtbetalingOgKontonummer";
import { JournalpostList } from "~/components/journalposter/JournalpostList";
import { MeldFraOmEndring } from "~/components/meld-fra-om-endring/MeldFraOmEndring";
import { SendMeldekortKort } from "~/components/SendMeldekortKort/SendMeldekortKort";
import { Shortcuts } from "~/components/shortcuts/Shortcuts";
import { UxsignalsWidget } from "~/components/UxsignalsWidget";
import { getEnv } from "~/utils/env.utils";
import { useSanity } from "~/hooks/useSanity";
import { BrukerStatus } from "~/seksjoner/brukerstatus/BrukerStatus";
import MeldekortSeksjon from "~/seksjoner/meldekort/MeldekortSeksjon";
import { Arbeidssoker } from "~/seksjoner/arbeidssoker/Arbeidssoker";

export default function MineDagpenger() {
  const { getAppText } = useSanity();

  useEffect(() => {
    // Task analytic Spørreundersøkelse for gammel og ny vedtaksbrev
    if (getEnv("IS_LOCALHOST") !== "true") {
      setTimeout(() => {
        // @ts-expect-error -- window.TA blir satt av eksternt analyseskript
        if (typeof window.TA === "function") {
          // @ts-expect-error -- window.TA blir satt av eksternt analyseskript
          window.TA("start", "03411");
        }
      }, 1000);
    }
  }, []);

  return (
    <main id="maincontent" tabIndex={-1}>
      <section className="pageSection">
        <Heading size="xlarge">{getAppText("sidetittel")}</Heading>
        <SendMeldekortKort />
        <BrukerStatus />
      </section>
      <UxsignalsWidget />
      <MeldekortSeksjon />
      <Arbeidssoker />
      <UtbetalingOgKontonummer />
      <MeldFraOmEndring />
      <Shortcuts />
      <JournalpostList />
    </main>
  );
}
