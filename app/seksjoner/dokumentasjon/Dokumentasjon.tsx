import { Alert, Button, Heading } from "@navikt/ds-react";
import { useEffect, useRef, useState } from "react";
import { useSanity } from "~/hooks/useSanity";
import { useTypedRouteLoaderData } from "~/hooks/useTypedRouteLoaderData";
import styles from "./Dokumentasjon.module.css";
import { Dokumentkort } from "./Dokumentkort";

const NUMBER_OF_DOCUMENTS_TO_SHOW_BY_DEFAULT = 5;

export function Dokumentasjon() {
  const [showAll, setShowAll] = useState(false);
  const firstRevealedDocument = useRef<HTMLLIElement>(null);
  const { getAppText } = useSanity();
  const { journalposter } = useTypedRouteLoaderData("root");

  useEffect(() => {
    if (showAll) {
      firstRevealedDocument.current?.querySelector<HTMLElement>("a, button")?.focus();
    }
  }, [showAll]);

  if (journalposter.status === "error") {
    return (
      <section className="pageSection">
        <Alert variant="error">{getAppText("journalpost.feil-ved-henting-av-dokumenter")}</Alert>
      </section>
    );
  }

  const relevanteDokumenter = journalposter.data.filter(
    ({ tittel, dokumenter }) =>
      !tittel?.toLowerCase().includes("meldekort") &&
      !dokumenter.some(
        (dokument) =>
          dokument.type === "Hoved" && dokument.tittel?.toLowerCase().includes("meldekort")
      )
  );

  if (relevanteDokumenter.length === 0) {
    return null;
  }

  const dokumenterSomSkalVises = relevanteDokumenter.slice(
    0,
    showAll ? relevanteDokumenter.length : NUMBER_OF_DOCUMENTS_TO_SHOW_BY_DEFAULT
  );

  return (
    <section className="pageSection" id="dokumentliste">
      <Heading level="2" size="large">
        {getAppText("journalpost.seksjonstittel")}
      </Heading>
      <ul className={styles.dokumentliste} id="dokumentliste-innhold">
        {dokumenterSomSkalVises.map((journalpost, index) => (
          <li
            key={journalpost.journalpostId}
            ref={index === NUMBER_OF_DOCUMENTS_TO_SHOW_BY_DEFAULT ? firstRevealedDocument : undefined}
          >
            <Dokumentkort {...journalpost} />
          </li>
        ))}
      </ul>
      {!showAll && relevanteDokumenter.length > NUMBER_OF_DOCUMENTS_TO_SHOW_BY_DEFAULT && (
        <div className={styles.showAllDocumentButtonContainer}>
          <Button
            variant="secondary"
            aria-controls="dokumentliste-innhold"
            onClick={() => setShowAll(true)}
          >
            {getAppText("journalpost.vis-alle-dokumenter")} ({relevanteDokumenter.length})
          </Button>
        </div>
      )}
    </section>
  );
}
