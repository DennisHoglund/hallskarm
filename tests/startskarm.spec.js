const { test, expect, bild } = require('./hjalp');
const { mocka, installningar, STANDARD_INST } = require('./mock');

test.describe('Startskärmen', () => {
  test('klocka, datum, vecka och namnsdag visas', { annotation: { type: 'testfall', description: 'TC-TID-01' } }, async ({ skarm: page }) => {
    await expect(page.locator('#klocka')).toHaveText('08:42');
    await expect(page.locator('#veckodag')).toHaveText('söndag');
    await expect(page.locator('#datum')).toHaveText('8 november 2026');
    await expect(page.locator('#vecka')).toHaveText('vecka 45');
    await expect(page.locator('#namnsdag-etikett')).toHaveText('Namnsdag');
    await expect(page.locator('#namnsdag')).toHaveText('Eskil');
    await expect(page.locator('#sol')).toHaveText('07:39\u2009–\u200915:41');
    await bild(page, 'Startskärmen (dag)');
  });

  test('dagsljuset visar längd, ändring och dagar till vändningen', { annotation: { type: 'testfall', description: 'TC-TID-02' } }, async ({ skarm: page }) => {
    await expect(page.locator('#dagsljus-langd')).toHaveText('8 h 02');
    await expect(page.locator('#dagsljus-andring')).toHaveText('−4 min/dag');
    await expect(page.locator('#dagsljus-vander')).toHaveText('Vänder om 43 dagar');
    const pts = await page.locator('#dagsljus-linje').getAttribute('points');
    expect(pts.split(' ').length).toBeGreaterThan(50);
  });

  test('namnsdagen visar streck om tjänsten inte svarar', { annotation: { type: 'testfall', description: 'TC-TID-03' } }, async ({ page, api }) => {
    api.nere.dagar = true;
    await page.goto('./');
    await expect(page.locator('#klocka')).toHaveText('08:42');
    await expect(page.locator('#namnsdag')).toHaveText('–');
  });

  test('en dag utan namnsdag visar helgdagen och morgondagens namn', { annotation: { type: 'testfall', description: 'TC-TID-04' } }, async ({ page }) => {
    await mocka(page, { tid: '2026-12-25T12:10:00+01:00' });
    await page.route(/sholiday\.faboul\.se/, (route) => {
      const juldagen = route.request().url().endsWith('/2026/12/25');
      return route.fulfill({
        headers: { 'access-control-allow-origin': '*' }, contentType: 'application/json',
        body: JSON.stringify({ dagar: [juldagen ? { namnsdag: [], helgdag: 'Juldagen' } : { namnsdag: ['Stefan', 'Staffan'] }] })
      });
    });
    await installningar(page, STANDARD_INST);
    await page.goto('./');
    await expect(page.locator('#helgdag')).toHaveText('Juldagen');
    await expect(page.locator('#namnsdag-etikett')).toHaveText('Namnsdag i morgon');
    await expect(page.locator('#namnsdag')).toHaveText('Stefan, Staffan');
  });
});
