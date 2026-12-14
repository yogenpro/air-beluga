import assert from 'node:assert/strict';
import type { Browser } from 'playwright';
import { dailyForDate, type ContentLibrary } from '../../src/content/library';
import { playQueue } from './browser-milestone3';

export async function runNetworkBrowserChecks(
  browser: Browser,
  baseURL: string,
  library: ContentLibrary,
) {
  for (const [name, viewport] of [
    ['desktop', { width: 1440, height: 1000 }],
    ['mobile', { width: 390, height: 844 }],
  ] as const) {
    const context = await browser.newContext({ viewport });
    const page = await context.newPage();
    const errors: string[] = [];
    const homeRequests: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('request', (request) => homeRequests.push(request.url()));
    await page.clock.install({ time: new Date('2026-11-04T12:00:00Z') });
    await page.goto(baseURL);
    await page.getByText('SFO · Tokyo connections', { exact: true }).waitFor();
    const jsonRequests = homeRequests.filter((url) => url.endsWith('.json'));
    const expectedJsonCount =
      dailyForDate(library, '2026-11-04')?.content.manifest.contentVersion ===
      library.current.manifest.contentVersion
        ? 2
        : 3;
    assert.equal(
      jsonRequests.length,
      expectedJsonCount,
      `${name}: cold terminal boot should fetch only releases.json, active bundle, and today's archive if different, got ${jsonRequests.join(', ')}`,
    );
    assert(
      !homeRequests.some((url) => url.includes('issuer-patterns')),
      `${name}: cold terminal boot should not preload document atlases before entering a shift`,
    );
    for (const date of ['2026-11-04', '2026-11-05', '2026-11-06']) {
      const daily = dailyForDate(library, date)!;
      const pool = daily.content.dailyPools.find(
        (pool) => pool.id === daily.selection.poolId,
      )!;
      const stage = daily.content.stages.find(
        (stage) => stage.id === pool.stageId,
      )!;
      await page.goto(`${baseURL}/?mode=daily&date=${date}`);
      await page
        .getByRole('heading', { name: stage.title, exact: true })
        .waitFor();
      assert(
        (await page.locator('.counter-sign').innerText()).includes(
          stage.departureAirport,
        ),
      );
      // Route network reference links remain accessible inside Shift info.
      await page
        .getByRole('button', { name: 'Shift info', exact: true })
        .click();
      await page
        .getByRole('link', {
          name: `${stage.network!.modeledOn} network 1`,
          exact: true,
        })
        .waitFor();
      await page
        .getByRole('button', { name: 'Back to counter', exact: true })
        .click();
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      if (date === '2026-11-04') {
        await playQueue(page, daily.content, daily.selection.caseIds, {
          reload: true,
        });
        await page
          .getByText('6 of 6 correct · 750 of 750 points.', { exact: true })
          .waitFor();
        await page.getByText(/Your first daily result is saved/).waitFor();
        await page
          .getByRole('button', { name: 'Shift history', exact: true })
          .click();
        await page
          .getByRole('button', {
            name: `View shift report for ${date}`,
            exact: true,
          })
          .click();
        await page
          .getByText('6 of 6 correct · 750 of 750 points.', { exact: true })
          .waitFor();
      }
    }
    for (const stage of library.current.stages.filter(
      (stage) => stage.network,
    )) {
      await page.goto(`${baseURL}/?mode=stage`);
      await page
        .getByRole('heading', { name: 'Practice shifts', exact: true })
        .waitFor();
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      await page.getByRole('button', { name: new RegExp(stage.title) }).click();
      await playQueue(page, library.current, stage.caseIds, {
        afterInspect: async (id) => {
          if (id === 'ana-003') {
            // Verify ground transfer badge is visible and clickable to jump straight to JP transfer rules.
            const groundBtn = page.getByRole('button', {
              name: /Ground transfer · Enters Japan/,
            });
            await groundBtn.waitFor({ state: 'visible' });
            await groundBtn.click();
            await page
              .getByText(
                /Leaving the transit area, collecting baggage landside/,
              )
              .waitFor({ state: 'visible' });
            await page.getByRole('button', { name: /Show all/ }).click();
            if (name === 'mobile') {
              await page
                .getByRole('button', { name: 'Passenger', exact: true })
                .click();
            }
          }
          if (id === 'ana-001') {
            if (name === 'mobile')
              await page
                .getByRole('button', { name: 'Travel reference', exact: true })
                .click();
            await page
              .getByRole('group', { name: 'Jurisdiction', exact: true })
              .getByRole('button', { name: 'HK · Hong Kong SAR', exact: true })
              .click();
            await page.getByText('1 matching rule', { exact: true }).waitFor();
            if (name === 'mobile')
              await page
                .getByRole('button', { name: 'Passenger', exact: true })
                .click();
          }
          assert(
            await page.evaluate(
              () => document.documentElement.scrollWidth <= innerWidth,
            ),
          );
          if (id === 'ana-003')
            await page.screenshot({
              path: `test-results/${name}-network-transfer.png`,
              fullPage: true,
            });
        },
      });
      await page
        .getByText('8 of 8 correct · 1000 of 1000 points.', { exact: true })
        .waitFor();
    }
    assert.deepEqual(errors, []);
    await context.close();
    console.log(
      `${name}: three rotating network shifts, new daily/history, all 24 practice outcomes, ground transfer lookup and jurisdiction filter passed.`,
    );
  }
}
