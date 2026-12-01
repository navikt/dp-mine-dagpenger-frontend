import { describe, expect, test } from "vitest";
import { formaterGjenståendeTid, harAktivDagpengerRett } from "./brukerstatus.utils";

describe("harAktivDagpengerRett", () => {
  test(`skal returnere true når status er success og data er true`, () => {
    // Gitt
    const aktivDagpengerett = { status: "success" as const, data: true };

    // Når
    const resultat = harAktivDagpengerRett(aktivDagpengerett);

    // Så
    expect(resultat).toBe(true);
  });

  test.each([
    { dager: 104, tekst: "20 uker og 4 dager" },
    { dager: 10, tekst: "2 uker" },
    { dager: 6, tekst: "1 uke og 1 dag" },
    { dager: 5, tekst: "1 uke" },
    { dager: 4, tekst: "4 dager" },
    { dager: 1, tekst: "1 dag" },
    { dager: 0, tekst: "0 dager" },
  ])("formaterer $dager stønadsdager som $tekst", ({ dager, tekst }) => {
    expect(formaterGjenståendeTid(dager)).toBe(tekst);
  });

  test(`skal returnere false når status er success og data er false`, () => {
    // Gitt
    const aktivDagpengerett = { status: "success" as const, data: false };

    // Når
    const resultat = harAktivDagpengerRett(aktivDagpengerett);

    // Så
    expect(resultat).toBe(false);
  });

  test(`skal returnere false når status er error`, () => {
    // Gitt
    const aktivDagpengerett = {
      status: "error" as const,
      error: {
        statusCode: 500,
        statusText: "Klarte ikke hente aktiv dagpengerett",
      },
    };

    // Når
    const resultat = harAktivDagpengerRett(aktivDagpengerett);

    // Så
    expect(resultat).toBe(false);
  });
});
