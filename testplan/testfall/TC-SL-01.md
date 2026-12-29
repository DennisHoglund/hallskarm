[← Testplan](../index.md)

# TC-SL-01 · En rad per linje och riktning med första turen man hinner till

| | |
|---|---|
| **Område** | SL-avgångar |
| **Prioritet** | Hög |
| **Typ** | 🤖 Automatiserad |
| **Krav** | [SPEC.md](../../SPEC.md) |
| **Playwright** | [`tests/sl.spec.js`](../../tests/sl.spec.js#L5) – *en rad per linje och riktning med första turen man hinner till* |

## Förutsättningar

- En hållplats vald, gångtid 3 min

## Steg

| # | Gör så här | Förväntat resultat |
|---|---|---|
| 1 | Titta på högra delen | En rad per linje och riktning med linje, destination och minuter till första turen man hinner till |
| 2 | Hitta en linje med en tur inom 3 minuter | Turen står i grått före nästa tur |
| 3 | Läs den lilla texten efter destinationen | Läge eller spår, trafikslag när det inte är buss och "sedan" med turen efter |

## Resultat

- [ ] Godkänt
- [ ] Underkänt – notera vad som hände:
