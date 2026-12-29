const { test, expect, bild } = require('./hjalp');
const { installningar, STANDARD_INST, KARLAPLAN } = require('./mock');

test.describe('SL-avgångar', () => {
  test('en rad per linje och riktning med första turen man hinner till', { annotation: { type: 'testfall', description: 'TC-SL-01' } }, async ({ skarm: page }) => {
    const rader = page.locator('.avg');
    // Gärdet: 72 Ropsten 3, 13 Norsborg 6 och 18, 1 Stora Essingen 9, 13 Ropsten 0,5 och 12, 72 Gullmarsplan 15
    await expect(rader).toHaveCount(5);
    await expect(rader.locator('.mal b')).toHaveText(['Ropsten', 'Norsborg', 'Stora Essingen', 'Ropsten', 'Gullmarsplan']);
    await expect(rader.locator('.min')).toHaveText(['3 min', '6 min', '9 min', '12 min', '15 min']);
    await expect(rader.nth(0).locator('.linje')).toHaveText('72');
    await expect(rader.nth(0).locator('.mal span')).toHaveText('läge A');
    await expect(rader.nth(1).locator('.linje')).toHaveText('13');
    await expect(rader.nth(1).locator('.linje')).toHaveClass(/metro rod/);
    await expect(rader.nth(1).locator('.mal span')).toHaveText('Tunnelbana · spår 2 · sedan 18 min');
    // Turen som går nu hinner man inte till – den står i grått före nästa
    await expect(rader.nth(3).locator('.missad')).toHaveText('Nu');
    await expect(page.locator('.missad')).toHaveCount(1);
    await expect(page.locator('.hp-namn')).toHaveText('Gärdet');
    await expect(page.locator('.hp-gang')).toHaveText('3 min att gå');
  });

  test('gångtiden väljs per hållplats och styr vilka turer man hinner till', { annotation: { type: 'testfall', description: 'TC-SL-10' } }, async ({ skarm: page }) => {
    await page.locator('#knapp-inst').click();
    await expect(page.locator('select[data-gang="0"]')).toHaveValue('3');
    await page.locator('select[data-gang="0"]').selectOption('7');
    await page.locator('#inst-klar').click();
    await expect(page.locator('.hp-gang')).toHaveText('7 min att gå');
    // 13 Norsborg går om 6 min (för tidigt) och 18 min
    const norsborg = page.locator('.avg', { hasText: 'Norsborg' });
    await expect(norsborg.locator('.missad')).toHaveText('6');
    await expect(norsborg.locator('.min')).toHaveText('18 min');
    // 72 Ropsten har bara en tur, som man inte hinner till: nedtonad och sist
    await expect(page.locator('.avg.forsent .mal b')).toHaveText('Ropsten');
    await expect(page.locator('.avg').last()).toHaveClass(/forsent/);
    // Utan gångtid visas nästa tur som vanligt
    await page.locator('#knapp-inst').click();
    await page.locator('select[data-gang="0"]').selectOption('0');
    await page.locator('#inst-klar').click();
    await expect(page.locator('.hp-gang')).toHaveCount(0);
    await expect(page.locator('.avg').first().locator('.min')).toHaveText('Nu');
    await expect(page.locator('.avg').first().locator('.min')).toHaveClass(/nu/);
    // Valet finns kvar efter omstart
    await page.reload();
    await page.locator('#knapp-inst').click();
    await expect(page.locator('select[data-gang="0"]')).toHaveValue('0');
  });

  test('en inställd tur visas överstruken före nästa', { annotation: { type: 'testfall', description: 'TC-SL-11' } }, async ({ page, api }) => {
    const norsborg = Object.values(api.avgangar)[0].find((d) => d.destination === 'Norsborg');
    norsborg.state = 'CANCELLED';
    await installningar(page, STANDARD_INST);
    await page.goto('./');
    const rad = page.locator('.avg', { hasText: 'Norsborg' });
    await expect(rad.locator('.missad')).toHaveText('6');
    await expect(rad.locator('.missad')).toHaveClass(/installd/);
    expect((await rad.locator('.missad').boundingBox()).width).toBeLessThan(60);
    await expect(rad.locator('.min')).toHaveText('18 min');
  });

  test('lägg till hållplats genom att söka', { annotation: { type: 'testfall', description: 'TC-SL-02' } }, async ({ page, api }) => {
    await page.goto('./');
    // Första gången öppnas inställningarna av sig själva
    await expect(page.locator('#inst')).toBeVisible();
    await page.locator('#hp-sok').fill('gardet');
    await expect(page.locator('#hp-traffar button').first()).toContainText('Gärdet');
    await bild(page, 'Sök hållplats');
    await page.locator('#hp-traffar button').first().click();
    await expect(page.locator('#hallplatser li b')).toHaveText('Gärdet');
    // Första hållplatsen blir hemmets läge
    await expect(page.locator('#plats-namn')).toHaveText('Gärdet');
    await page.locator('#inst-klar').click();
    await expect(page.locator('#inst')).toBeHidden();
    await expect(page.locator('.avg').first()).toBeVisible();
    // Valet finns kvar efter omstart
    await page.reload();
    await expect(page.locator('.hp-namn')).toHaveText('Gärdet');
    expect(api.anrop.filter((a) => a.typ === 'slSites').length).toBe(1);
  });

  test('välj bort buss så visas bara tunnelbana', { annotation: { type: 'testfall', description: 'TC-SL-03' } }, async ({ skarm: page }) => {
    await page.locator('#knapp-inst').click();
    await page.locator('#hallplatser label', { hasText: 'Buss' }).click();
    await page.locator('#inst-klar').click();
    await expect(page.locator('.avg[data-lage="BUS"]')).toHaveCount(0);
    await expect(page.locator('.avg[data-lage="METRO"]').first()).toBeVisible();
    await expect(page.locator('.avg')).toHaveCount(2);
  });

  test('flera hållplatser visas var för sig', { annotation: { type: 'testfall', description: 'TC-SL-04' } }, async ({ page, api }) => {
    await installningar(page, { ...STANDARD_INST, hallplatser: [...STANDARD_INST.hallplatser, { id: KARLAPLAN.id, namn: 'Karlaplan', lagen: ['METRO', 'BUS'] }] });
    await page.goto('./');
    await expect(page.locator('.hp')).toHaveCount(2);
    await expect(page.locator('.hp').nth(1).locator('.hp-namn')).toHaveText('Karlaplan');
    // Så många rader som får plats, men aldrig fler än tre per hållplats och aldrig utanför rutan
    const antal = await page.locator('.hp').nth(0).locator('.avg').count();
    expect(antal).toBeGreaterThanOrEqual(2);
    expect(antal).toBeLessThanOrEqual(3);
    expect(await page.locator('#sl-lista').evaluate((el) => el.scrollHeight <= el.clientHeight + 1)).toBe(true);
    await expect(page.locator('.hp').nth(1).locator('.avg').first().locator('.mal b')).toHaveText('Radiohuset');
    await bild(page, 'Två hållplatser');
  });

  test('när SL inte svarar visas ett felmeddelande', { annotation: { type: 'testfall', description: 'TC-SL-05' } }, async ({ page, api }) => {
    api.nere.sl = true;
    await installningar(page, STANDARD_INST);
    await page.goto('./');
    await expect(page.locator('#sl-status')).toHaveText('Kunde inte hämta just nu. Försöker igen strax.');
    await expect(page.locator('.hp .tom')).toHaveText('Kunde inte hämta avgångar.');
  });

  test('utan hållplats finns en knapp för att välja', { annotation: { type: 'testfall', description: 'TC-SL-06' } }, async ({ page, api }) => {
    await installningar(page, { plats: STANDARD_INST.plats, hallplatser: [] });
    await page.goto('./');
    await expect(page.locator('#inst')).toBeHidden();
    await page.locator('#sl-valj').click();
    await expect(page.locator('#inst')).toBeVisible();
  });
});
