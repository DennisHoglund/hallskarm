[← Testplan](../index.md)

# TC-SL-11 · En inställd tur visas överstruken före nästa

| | |
|---|---|
| **Område** | SL-avgångar |
| **Prioritet** | Medel |
| **Typ** | 🤖 Automatiserad |
| **Krav** | [SPEC.md](../../SPEC.md) |
| **Playwright** | [`tests/sl.spec.js`](../../tests/sl.spec.js#L49) – *en inställd tur visas överstruken före nästa* |

## Förutsättningar

- SL har ställt in en tur på en linje som går från hållplatsen

## Steg

| # | Gör så här | Förväntat resultat |
|---|---|---|
| 1 | Titta på linjens rad | Den inställda turen är grå och överstruken, nästa tur står stort |

## Resultat

- [ ] Godkänt
- [ ] Underkänt – notera vad som hände:
