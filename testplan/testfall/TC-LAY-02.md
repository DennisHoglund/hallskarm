[← Testplan](../index.md)

# TC-LAY-02 · Liten skärm (natt): datum, sol och namnsdag på en rad, inga överlappande avgångar

| | |
|---|---|
| **Område** | Layout |
| **Prioritet** | Hög |
| **Typ** | 🤖 Automatiserad |
| **Krav** | [SPEC.md](../../SPEC.md) |
| **Playwright** | [`tests/layout.spec.js`](../../tests/layout.spec.js#L14) – *liten skärm (natt): datum, sol och namnsdag på en rad, inga överlappande avgångar* |

## Förutsättningar

- iPad Air 2 (1024×768) i Safari med adressfältet synligt, natttema, två namn på namnsdagen

## Steg

| # | Gör så här | Förväntat resultat |
|---|---|---|
| 1 | Titta på övre raden | Sol upp – ned, namnsdagen och datumet står på en rad var och krockar inte |
| 2 | Titta på avgångarna | Bara hela rader visas, "Uppdaterad" står uppe till höger |

## Resultat

- [ ] Godkänt
- [ ] Underkänt – notera vad som hände:
