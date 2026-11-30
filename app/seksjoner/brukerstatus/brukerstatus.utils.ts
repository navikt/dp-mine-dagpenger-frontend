import type { INetworkResponse } from "~/models/networkResponse";

export function harAktivDagpengerRett(aktivDagpengerett: INetworkResponse<boolean>): boolean {
  return aktivDagpengerett.status === "success" && aktivDagpengerett.data === true;
}

export function formaterGjenståendeTid(antallDager: number): string {
  const uker = Math.floor(antallDager / 5);
  const dager = antallDager % 5;
  const dagTekst = `${dager} ${dager === 1 ? "dag" : "dager"}`;

  if (uker === 0) {
    return dagTekst;
  }

  const ukeTekst = `${uker} ${uker === 1 ? "uke" : "uker"}`;
  return dager === 0 ? ukeTekst : `${ukeTekst} og ${dagTekst}`;
}
