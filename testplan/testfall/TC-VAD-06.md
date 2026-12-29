[← Testplan](../index.md)

# TC-VAD-06 · Kurvan visar tolv timmar och när nederbörden väntas

| | |
|---|---|
| **Område** | Väder |
| **Prioritet** | Medel |
| **Typ** | 🤖 Automatiserad |
| **Krav** | [SPEC.md](../../SPEC.md) |
| **Playwright** | [`tests/vader.spec.js`](../../tests/vader.spec.js#L19) – *kurvan visar tolv timmar och när nederbörden väntas* |

## Förutsättningar

- Plats vald
- Uppehåll nu men nederbörd inom tolv timmar

## Steg

| # | Gör så här | Förväntat resultat |
|---|---|---|
| 1 | Titta på kurvan i väderpanelen | Temperatur var tredje timme från den pågående timmen, blå staplar där det väntas nederbörd |
| 2 | Läs raden under vinden | "Uppehåll just nu, … från" och timmen då det börjar |

## Resultat

- [ ] Godkänt
- [ ] Underkänt – notera vad som hände:
