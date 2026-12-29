[← Testplan](../index.md)

# TC-TID-04 · En dag utan namnsdag visar helgdagen och morgondagens namn

| | |
|---|---|
| **Område** | Klocka och datum |
| **Prioritet** | Låg |
| **Typ** | 🤖 Automatiserad |
| **Krav** | [SPEC.md](../../SPEC.md) |
| **Playwright** | [`tests/startskarm.spec.js`](../../tests/startskarm.spec.js#L31) – *en dag utan namnsdag visar helgdagen och morgondagens namn* |

## Förutsättningar

- Dagen saknar namnsdag, t.ex. juldagen

## Steg

| # | Gör så här | Förväntat resultat |
|---|---|---|
| 1 | Titta på raderna under datumet | Helgdagen står före veckonumret och "Namnsdag i morgon" visar morgondagens namn |

## Resultat

- [ ] Godkänt
- [ ] Underkänt – notera vad som hände:
