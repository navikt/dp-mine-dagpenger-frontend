import type { ISoknad } from "~/models/hentSøknader.server";
import { useSanity } from "~/hooks/useSanity";
import { getEnv } from "~/utils/env.utils";
import styles from "./BrukerStatus.module.css";
import { BodyShort, Box, Heading, Tag } from "@navikt/ds-react";
import { FormattedDate } from "~/components/FormattedDate";
import { ExternalLink } from "~/components/ExternalLink";

interface IProps {
  soknad: ISoknad;
}

export function FullforteSoknad({ soknad }: IProps) {
  const { søknadId, tittel, innsendtTimestamp } = soknad;
  const { getAppText } = useSanity();

  const ettersendingUrl = `${getEnv("DP_BRUKERDIALOG_URL")}/${søknadId}/ettersending`;
  const kvitteringUrl = `${getEnv("DP_BRUKERDIALOG_URL")}/${søknadId}/kvittering`;

  return (
    <article className={styles.soknadContainer}>
      <div className={styles.soknadContent}>
        <Heading level="2" size="small">
          {tittel}
        </Heading>
        <BodyShort className={styles.soknadDate} size="small">
          {getAppText("fullfort-soknad.sendt-dato.label-tekst")}{" "}
          <FormattedDate date={innsendtTimestamp} />
        </BodyShort>
      </div>
      <div className={styles.soknadLinksContainer}>
        <ExternalLink to={ettersendingUrl} asButtonVariant="primary" size="small">
          {getAppText("fullfort-soknad.send-dokumentasjon.knapp-tekst")}
        </ExternalLink>
        <ExternalLink to={kvitteringUrl} asButtonVariant="secondary" size="small">
          {getAppText("fullfort-soknad.se-soknad.knapp-tekst")}
        </ExternalLink>
      </div>
    </article>
  );
}

export function PaabegynteSoknad({ soknad }: IProps) {
  const { tittel, oppdatertTidspunkt } = soknad;
  const soknadUrl = `${getEnv("DP_BRUKERDIALOG_URL")}/${soknad.søknadId}/personalia`;
  const { getAppText } = useSanity();

  return (
    <Box borderRadius="8" background="neutral-soft">
      <article className={styles.soknadContent}>
        <Heading level="2" size="small">
          {tittel} {getAppText("paabegynt-soknad.paabegynt-status")}
        </Heading>
        <BodyShort className={styles.soknadDate} size="small">
          {getAppText("paabegynt-soknad.sist-endret.label-tekst")}
          <FormattedDate date={oppdatertTidspunkt} />
        </BodyShort>
        <Tag variant="neutral" size="small" className="mt-4">
          {getAppText("paabegynt-soknad.soknad-er-ikke-sendt-inn")}
        </Tag>
      </article>
      <div className={styles.soknadLinksContainer}>
        <ExternalLink to={soknadUrl} asButtonVariant="secondary" size="small">
          {getAppText("paabegynt-soknad.fortsett-paa-soknaden")}
        </ExternalLink>
      </div>
    </Box>
  );
}
