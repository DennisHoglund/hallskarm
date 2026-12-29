const { test, expect, bild } = require('./hjalp');
const { mocka, installningar, STANDARD_INST } = require('./mock');

// iPad Air 2 i liggande läge med Safaris adressfält (1024×768 minus ca 70 px)
const AIR2_SAFARI = { width: 1024, height: 690 };

async function enRad(locator) {
  const box = await locator.boundingBox();
  const radhojd = await locator.evaluate((el) => parseFloat(getComputedStyle(el).fontSize) * 1.6);
  return box.height <= radhojd;
}

const FALL = [
  { namn: 'dag', tid: '2026-11-09T11:30:00+01:00', annotation: { type: 'testfall', description: 'TC-LAY-01' } },
  { namn: 'natt', tid: '2026-11-09T19:30:00+01:00', annotation: { type: 'testfall', description: 'TC-LAY-02' } }
];

for (const { namn, tid, annotation } of FALL) {
  test(`liten skärm (${namn}): datum, sol och namnsdag på en rad, inga överlappande avgångar`, { annotation }, async ({ page }) => {
    const api = await mocka(page, { tid });
    await page.route(/sholiday\.faboul\.se/, (route) => route.fulfill({
      headers: { 'access-control-allow-origin': '*' }, contentType: 'application/json',
      body: JSON.stringify({ dagar: [{ datum: '2026-11-09', namnsdag: ['Teodor', 'Teodora'] }] })
    }));
    await page.setViewportSize(AIR2_SAFARI);
    await installningar(page, STANDARD_INST);
    await page.goto('./');
    await expect(page.locator('#namnsdag')).toHaveText('Teodor, Teodora');
    await expect(page.locator('.flyg-anrop')).toBeVisible();
    await expect.poll(() => enRad(page.locator('#sol'))).toBe(true);
    await expect.poll(() => enRad(page.locator('#namnsdag'))).toBe(true);
    await expect.poll(() => enRad(page.locator('#datum'))).toBe(true);
    // Datum och sol krockar inte, och ingenting sticker ut i sidled
    const datum = await page.locator('.datum').boundingBox();
    const sol = await page.locator('.fakta').boundingBox();
    expect(datum.x + datum.width).toBeLessThanOrEqual(sol.x);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    // Statusen står uppe till höger, i nivå med hållplatsens namn och utan att krocka med det
    const namn = await page.locator('.hp-gang').boundingBox();
    const status = await page.locator('#sl-status').boundingBox();
    expect(namn.x + namn.width).toBeLessThanOrEqual(status.x);
    // Sista avgången slutar ovanför nedre raden
    const sista = await page.locator('.avg').last().boundingBox();
    const botten = await page.locator('.botten').boundingBox();
    expect(sista.y + sista.height).toBeLessThanOrEqual(botten.y + 1);
    await bild(page, `iPad Air 2 med adressfält (${namn})`);
  });
}

test('inget sticker ut i sidled, inte ens med ett brett reservtypsnitt', { annotation: { type: 'testfall', description: 'TC-LAY-03' } }, async ({ page }) => {
  await mocka(page);
  await installningar(page, STANDARD_INST);
  await page.goto('./');
  await expect(page.locator('.avg').first()).toBeVisible();
  await expect(page.locator('#el-rad')).toBeVisible();
  for (const typsnitt of ['', '* { font-family: monospace !important; }']) {
    if (typsnitt) await page.addStyleTag({ content: typsnitt });
    for (const [width, height] of [[1112, 834], [1024, 690], [834, 1112]]) {
      await page.setViewportSize({ width, height });
      for (const s of ['#knapp-inst', '#el-rad', '.avg .min']) {
        await expect.poll(async () => {
          const b = await page.locator(s).first().boundingBox();
          return Math.round(b.x + b.width);
        }, { message: `${s} i ${width}×${height} ${typsnitt}` }).toBeLessThanOrEqual(width);
      }
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    }
    if (!typsnitt) await bild(page, 'Stående läge');
  }
});
