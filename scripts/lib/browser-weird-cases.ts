import assert from 'node:assert/strict';
import type { Browser } from 'playwright';
import { dailyForDate, type ContentLibrary } from '../../src/content/library';
import { playQueue } from './browser-milestone3';

export async function runWeirdCasesBrowserChecks(
  browser: Browser,
  baseURL: string,
  library: ContentLibrary,
) {
  const weirdCaseStages = library.current.stages.filter(
    (stage) => stage.corridor?.series === 'Weird Cases',
  );
  assert.equal(weirdCaseStages.length, 3, 'Expected 3 Weird Cases shifts');

  for (const [name, viewport] of [
    ['desktop', { width: 1440, height: 1000 }],
    ['mobile', { width: 390, height: 844 }],
  ] as const) {
    const context = await browser.newContext({ viewport });
    const page = await context.newPage();
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));

    await page.goto(`${baseURL}/?mode=stage`);
    await page
      .getByRole('heading', { name: 'Weird Cases series', exact: true })
      .waitFor();
    await page
      .getByRole('heading', { name: 'Weird Corridors series', exact: true })
      .waitFor();
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      `${name}: Weird Cases catalog must fit the viewport`,
    );
    if (name === 'desktop') {
      await page.screenshot({
        path: 'test-results/desktop-weird-cases-catalog.png',
        fullPage: true,
      });
    }

    // Play the Split Borders, CTA & Enclaves showcase shift end-to-end (exercises BIVS, Gibraltar 2026, Andorra ground border, Cyprus).
    const borders = weirdCaseStages.find(
      (stage) => stage.id === '014-split-borders-and-enclaves',
    )!;
    await page.getByRole('button', { name: new RegExp(borders.title) }).click();
    await playQueue(page, library.current, borders.caseIds, {
      afterQuestions: async (id) => {
        if (id === 'brd-001' && name === 'desktop') {
          await page.screenshot({
            path: 'test-results/desktop-weird-case-bivs.png',
            fullPage: true,
          });
        }
        assert(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
          `${name}: ${id} must fit viewport`,
        );
      },
    });
    await page
      .getByText('8 of 8 correct · 1000 of 1000 points.', { exact: true })
      .waitFor();

    // Verify 2026-12-20 UTC future daily rotation (cold boot = 2 JSON fetches, active v6 bundle!).
    const dailyContext = await browser.newContext({ viewport });
    const dailyPage = await dailyContext.newPage();
    const dailyErrors: string[] = [];
    const dailyHomeRequests: string[] = [];
    dailyPage.on('pageerror', (error) => dailyErrors.push(error.message));
    dailyPage.on('request', (request) => dailyHomeRequests.push(request.url()));
    await dailyPage.clock.install({ time: new Date('2026-12-20T12:00:00Z') });
    await dailyPage.goto(baseURL);
    await dailyPage
      .getByText('SIN · Transit-Zone Nightmares', { exact: true })
      .waitFor();
    const dailyJsonRequests = dailyHomeRequests.filter((url) =>
      url.endsWith('.json'),
    );
    assert.equal(
      dailyJsonRequests.length,
      2,
      `${name}: cold boot on 2026-12-20 should fetch only releases.json and active v6 bundle, got ${dailyJsonRequests.join(', ')}`,
    );

    const transitDaily = dailyForDate(library, '2026-12-20')!;
    await dailyPage.getByRole('button', { name: /Today's shift/ }).click();
    await dailyPage
      .getByRole('heading', { name: 'Transit-Zone Nightmares', exact: true })
      .waitFor();
    assert(
      (await dailyPage.locator('.counter-sign').innerText()).includes('SIN'),
      `${name}: 2026-12-20 daily counter sign should show SIN`,
    );
    await playQueue(
      dailyPage,
      transitDaily.content,
      transitDaily.selection.caseIds,
      { reload: true },
    );
    await dailyPage
      .getByText('6 of 6 correct · 750 of 750 points.', { exact: true })
      .waitFor();
    await dailyPage
      .getByRole('button', { name: 'Shift history', exact: true })
      .click();
    await dailyPage
      .getByRole('button', {
        name: 'View shift report for 2026-12-20',
        exact: true,
      })
      .click();
    await dailyPage
      .getByText('6 of 6 correct · 750 of 750 points.', { exact: true })
      .waitFor();

    // Spot-check the other two new Weird Cases daily dates (2026-12-22 YYZ & 2026-12-24 LGW).
    for (const [date, title, airport] of [
      ['2026-12-22', 'Paper Traps & Dual Citizenship', 'YYZ'],
      ['2026-12-24', 'Split Borders, CTA & Enclaves', 'LGW'],
    ] as const) {
      await dailyPage.goto(`${baseURL}/?mode=daily&date=${date}`);
      await dailyPage
        .getByRole('heading', { name: title, exact: true })
        .waitFor();
      assert(
        (await dailyPage.locator('.counter-sign').innerText()).includes(
          airport,
        ),
        `${name}: ${date} daily should show ${airport}`,
      );
      if (date === '2026-12-22' && name === 'desktop') {
        await dailyPage.screenshot({
          path: 'test-results/desktop-weird-case-daily-yyz.png',
          fullPage: true,
        });
      }
      assert(
        await dailyPage.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        `${name}: ${date} daily must fit viewport`,
      );
    }

    assert.deepEqual(dailyErrors, []);
    await dailyContext.close();
    assert.deepEqual(errors, []);
    await context.close();
    console.log(
      `${name}: Weird Cases catalog, Split Borders showcase shift, and v6 8-pool daily rotation (2026-12-20/22/24) passed.`,
    );
  }
}
