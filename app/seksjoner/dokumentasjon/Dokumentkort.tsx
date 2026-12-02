import { ExternalLinkIcon } from "@navikt/aksel-icons";
import { BodyShort, Box, Heading, Link } from "@navikt/ds-react";
import { HiddenDocument } from "~/components/hidden-document/HiddenDocument";
import { useSanity } from "~/hooks/useSanity";
import { hentAvsender } from "~/utils/avsenderMottaker";
import { formaterDato } from "~/utils/dato.utils";
import { getEnv } from "~/utils/env.utils";
import type { IJournalpost } from "~/utils/safJournalposter.utils";
import styles from "./Dokumentasjon.module.css";

export function Dokumentkort({
  journalpostId,
  tittel,
  datoMottatt,
  datoEkspedert,
  dokumenter,
  brukerErAvsenderEllerMottaker,
  journalposttype,
}: IJournalpost) {
  const { getAppText } = useSanity();

  const mainDocument = dokumenter.find((dokument) => dokument.type === "Hoved");
  const attachments = dokumenter.filter((dokument) => dokument.type === "Vedlegg");
  const sender = hentAvsender({ journalposttype, brukerErAvsenderEllerMottaker });
  const dokumentdato = journalposttype === "U" ? datoEkspedert : datoMottatt;
  const mainDocumentTitle =
    (mainDocument ? mainDocument.tittel : tittel) || getAppText("journalpost.dokument-uten-tittel");
  const metadata = (
    <>
      {dokumentdato && (
        <>
          <time dateTime={dokumentdato}>{formaterDato(dokumentdato)}</time>
          {" — "}
        </>
      )}
      {sender}
    </>
  );

  const basePath = getEnv("BASE_PATH").replace(/\/$/, "");
  const documentBaseUrl = `${basePath}/api/hent-dokument/${journalpostId}`;

  return (
    <Box
      as="article"
      padding="space-20"
      borderWidth="1"
      borderColor="neutral-subtle"
      borderRadius="12"
      aria-labelledby={`tittel-${journalpostId}`}
    >
      <Heading
        level="3"
        size="small"
        id={`tittel-${journalpostId}`}
        className={styles.documentTitle}
        spacing
      >
        {mainDocument?.brukerHarTilgang ? (
          <>
            <Link
              href={`${documentBaseUrl}/${mainDocument.dokumentInfoId}`}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${mainDocumentTitle} (åpnes i ny fane)`}
              className={styles.documentLink}
              data-color="neutral"
            >
              {mainDocumentTitle}
            </Link>
            <ExternalLinkIcon aria-hidden fontSize="1.5rem" className={styles.externalIcon} />
          </>
        ) : (
          mainDocumentTitle
        )}
      </Heading>
      <BodyShort>{metadata}</BodyShort>
      {!mainDocument?.brukerHarTilgang && <HiddenDocument />}
      {attachments.length > 0 && (
        <div className={styles.attachments}>
          <BodyShort weight="semibold" id={`vedlegg-${journalpostId}`}>
            Vedlegg
          </BodyShort>
          <ul className={styles.attachmentList} aria-labelledby={`vedlegg-${journalpostId}`}>
            {attachments.map((attachment) => {
              const title = attachment.tittel || getAppText("journalpost.dokument-uten-tittel");

              return (
                <li key={attachment.dokumentInfoId}>
                  {attachment.brukerHarTilgang ? (
                    <Link
                      href={`${documentBaseUrl}/${attachment.dokumentInfoId}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`${title} (åpnes i ny fane)`}
                      className={styles.documentLink}
                      inlineText
                    >
                      {title} <ExternalLinkIcon aria-hidden />
                    </Link>
                  ) : (
                    <>
                      <BodyShort>{title}</BodyShort>
                      <HiddenDocument />
                    </>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </Box>
  );
}
