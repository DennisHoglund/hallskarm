[← Testplan](../index.md)

# TC-SL-10 · Gångtiden väljs per hållplats och styr vilka turer man hinner till

| | |
|---|---|
| **Område** | SL-avgångar |
| **Prioritet** | Medel |
| **Typ** | 🤖 Automatiserad |
| **Krav** | [SPEC.md](../../SPEC.md) |
| **Playwright** | [`tests/sl.spec.js`](../../tests/sl.spec.js#L23) – *gångtiden väljs per hållplats och styr vilka turer man hinner till* |

## Förutsättningar

- En hållplats vald

## Steg

| # | Gör så här | Förväntat resultat |
|---|---|---|
| 1 | Öppna inställningarna och välj "Tid att gå dit" 7 min | Hållplatsens rubrik visar "7 min att gå", turer inom 7 minuter blir grå |
| 2 | Titta på en linje som bara har turer man missar | Raden är nedtonad och ligger sist |
| 3 | Välj "Räkna inte med" | Nästa tur visas alltid stort, "Nu" i accentfärg |
| 4 | Ladda om sidan | Valet finns kvar |

## Resultat

- [ ] Godkänt
- [ ] Underkänt – notera vad som hände:
