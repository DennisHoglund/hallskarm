[← Testplan](../index.md)

# TC-EL-01 · Elpriset visas med staplar på startskärmen

| | |
|---|---|
| **Område** | Elpris |
| **Prioritet** | Medel |
| **Typ** | 🤖 Automatiserad |
| **Krav** | [SPEC.md](../../SPEC.md) |
| **Playwright** | [`tests/elpris.spec.js`](../../tests/elpris.spec.js#L5) – *elpriset visas med staplar, dyrt och billigaste tid* |

## Förutsättningar

- Plats vald
- Förmiddag, priset just nu klart över dagens snitt

## Steg

| # | Gör så här | Förväntat resultat |
|---|---|---|
| 1 | Titta på rutan längst ner till höger | Elpris med öre/kWh just nu (inkl. moms) och staplar timme för timme, billigaste perioden i accentfärg |
| 2 | Kontrollera omdömet | "Dyrt" i accentfärg när priset är minst 30 % över snittet, "Billigt" i grönt när det är 30 % under, annars inget |
| 3 | Läs tipset | Billigaste tre timmarna i rad framåt, t.ex. "billigast 21–00" |

## Resultat

- [ ] Godkänt
- [ ] Underkänt – notera vad som hände:
