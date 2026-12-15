# dp-mine-dagpenger-frontend: Mine dagpenger søknader

Frontend-klient for mine dagpenger

## Komme i gang

Appen er basert på [React router](https://reactrouter.com)

```shell
pnpm install
pnpm run setup-env
pnpm run token-token
pnpm run dev
```

`pnpm run setup-env` lager en `.env` som er nødvendig for kunne kjøre opp applikasjonen lokalt.

`pnpm run token` genererer lokal token til `.env` fil og bruker det til å hente data fra dev-miljøet. Toknene er gyldig mellom 30 minutter til en time, kjør kommandoen på nytt dersom tokene er utløpt.

## Kjøre localhost med mock data

For å kjøre localhost med mock data kan du enkelt sette `USE_MOCKS="true"` i `.env` filen og restart localhost på nytt.

## Sikker logging med Team Logs

Når henting av journalposter fra SAF feiler, sender serveren feilmeldingen til [Team Logs](https://doc.nais.io/observability/logging/how-to/team-logs/). Team Logs er den private loggløsningen til teamet i Nais. Loggene lagres i Google Cloud Logging og vises ikke i Grafana Loki eller Elastic.

### Hvorfor Team Logs

Feilmeldingen fra SAF inneholder hele GraphQL-forespørselen, også fødselsnummeret til brukeren. Slike opplysninger skal ikke ligge i de vanlige loggene. Bare teamet har tilgang til Team Logs, så der kan vi logge hele feilen og fortsatt feilsøke.

Vær forsiktig med å logge fra SAF med `logger` eller `console.log`. De havner i Loki og Elastic, og kan inneholde fødselsnummer.

### Lese loggene

Åpne [Logs Explorer](https://console.cloud.google.com/logs/query) i Google Cloud-prosjektet til teamet og søk etter:

```text
resource.labels.container_name="dp-mine-dagpenger-frontend"
```

## Henvendelser

Spørsmål knyttet til koden eller prosjektet kan rettes mot:

- Nattaphong Klinjan, nattaphong.klinjan@nav.no

## For NAV-ansatte

Interne henvendelser kan sendes via Slack i kanalen #team-dagpenger-dev.

## Testing

```shell
pnpm run test
```

## Kode-konvensjoner

- Bruk engelsk for alt unntatt domenespesifikke termer (eks: faktum, seksjon).
- Filnavn:
  - Bruk PascalCase for React-komponenter.
  - Bruk kebab-case for rene ts-filer
- Named exports --> Alle eksporter skal være navngitt (unngå default)
- CSS:
  - Bruk css-modules - Unngå inline style.
  - Følg navnekonvensjon for tilhørende komponent.

## Git-konvensjoner

- Multi-line commits --> Første linje beskriver hva som er gjort (kort). Forklar hvorfor endringen er gjort på etterføllgende linjer
- Referer til Github-issue (navikt/dagpenger#[issue-nummer])
