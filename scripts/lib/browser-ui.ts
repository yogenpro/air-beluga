import assert from 'node:assert/strict';
import type { Browser, Page } from 'playwright';
import { dailyForDate, type ContentLibrary } from '../../src/content/library';
import { createDailySession } from '../../src/core/engine';
import { sessionProgressKey } from '../../src/storage/progress';
import { playQueue } from './browser-milestone3';

async function fits(page: Page) {
  assert(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
    'The UI must fit the viewport',
  );
}
export async function runUiBrowserChecks(
  browser: Browser,
  baseURL: string,
  library: ContentLibrary,
) {
  const date = '2026-10-26';
  const daily = dailyForDate(library, date)!;
  const progressKey = sessionProgressKey(
    createDailySession(daily.content, daily.selection),
  );
  for (const [name, viewport] of [
    ['desktop', { width: 1440, height: 1000 }],
    ['mobile', { width: 390, height: 844 }],
  ] as const) {
    const context = await browser.newContext({
      viewport,
      reducedMotion: 'reduce',
    });
    const page = await context.newPage();
    const errors: string[] = [];
    const requests: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('request', (request) => requests.push(request.url()));
    await page.clock.install({ time: new Date(`${date}T12:00:00Z`) });
    await page.goto(baseURL);
    const primary = page.getByRole('button', {
      name: "Today's shift · Start daily shift",
      exact: true,
    });
    await primary.waitFor();
    await page.evaluate(() => document.fonts.ready);
    await fits(page);
    // First-time player sees Start here nudge on Training without an interstitial.
    await page.getByText('Start here', { exact: true }).waitFor();
    assert.equal(
      await page.evaluate(() => localStorage.length),
      0,
      'The terminal must not start or overwrite a shift',
    );
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({
      path: `test-results/${name}-terminal.png`,
      fullPage: true,
    });
    await primary.focus();
    await page.keyboard.press('Enter');
    // Enters Counter 01 directly without a full-page briefing screen.
    await page.getByRole('heading', { name: /Passenger 1 of 6:/ }).waitFor();
    await page.locator('#document-passport').waitFor({ state: 'visible' });
    // Verify desktop above-the-fold layout starts the counter near the top.
    if (name === 'desktop') {
      const headingTop = await page
        .locator('#passenger-heading')
        .evaluate((el) => el.getBoundingClientRect().top);
      assert(
        headingTop < 200,
        `Desktop passenger heading should sit near top of viewport (top=${headingTop})`,
      );
    }
    await fits(page);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({
      path: `test-results/${name}-daily-desk.png`,
      fullPage: true,
    });
    // Open Shift info drawer and verify details + screenshot.
    await page.getByRole('button', { name: 'Shift info', exact: true }).click();
    await page.locator('#shift-info-drawer').waitFor({ state: 'visible' });
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({
      path: `test-results/${name}-shift-info.png`,
      fullPage: true,
    });
    await page
      .getByRole('button', { name: 'Back to counter', exact: true })
      .click();

    if (name === 'mobile') {
      await page
        .getByRole('button', { name: 'Travel reference', exact: true })
        .click();
      await page
        .getByRole('heading', { name: 'Travel reference', exact: true })
        .waitFor({ state: 'visible' });
      assert.equal(await page.locator('#passenger-pane').isVisible(), false);
      // Mobile manual shows persistent 1-line passenger ribbon.
      await page
        .locator('.mobile-passenger-ribbon')
        .waitFor({ state: 'visible' });
      await fits(page);
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({
        path: `test-results/${name}-reference.png`,
        fullPage: true,
      });
      await page
        .getByRole('button', { name: 'Passenger', exact: true })
        .click();
    } else {
      await page
        .getByRole('heading', { name: 'Travel reference', exact: true })
        .waitFor({ state: 'visible' });
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({
        path: `test-results/${name}-reference.png`,
        fullPage: true,
      });
    }

    await page
      .getByRole('button', { name: 'Back to terminal', exact: true })
      .click();
    await page
      .getByRole('button', {
        name: "Today's shift · Continue shift",
        exact: true,
      })
      .waitFor();
    await page.goBack();
    await page
      .getByText('Your saved progress has been restored.', { exact: true })
      .waitFor();
    await page.locator('#document-passport').waitFor({ state: 'visible' });
    await page.goForward();
    await page
      .getByRole('button', {
        name: "Today's shift · Continue shift",
        exact: true,
      })
      .click();
    const restored = await page.evaluate(
      (key) => JSON.parse(localStorage.getItem(key)!).session,
      progressKey,
    );
    assert.deepEqual(restored.caseIds, daily.selection.caseIds);
    assert(restored.inspectedDocumentIds.includes('passport'));
    await playQueue(page, daily.content, daily.selection.caseIds, {});
    await page
      .getByRole('heading', { name: 'Daily shift complete', exact: true })
      .waitFor();
    await page
      .getByText('6 of 6 correct · 750 of 750 points.', { exact: true })
      .waitFor();
    await page
      .getByRole('button', { name: 'Copy daily result', exact: true })
      .waitFor({ state: 'visible' });
    await fits(page);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({
      path: `test-results/${name}-shift-report.png`,
      fullPage: true,
    });
    await page
      .getByRole('button', { name: 'Back to terminal', exact: true })
      .first()
      .click();
    await page
      .getByRole('button', {
        name: "Today's shift · View shift report",
        exact: true,
      })
      .click();
    await page
      .getByRole('heading', { name: 'Daily shift complete', exact: true })
      .waitFor();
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
    await page
      .getByRole('navigation', { name: 'Game modes', exact: true })
      .getByRole('button', { name: 'Practice shifts', exact: true })
      .click();
    assert.equal(
      await page.locator('.catalog-card').count(),
      library.current.stages.filter(
        (stage) => stage.verificationStatus === 'VERIFIED',
      ).length,
      'The practice catalog must contain only source-reviewed shifts',
    );
    await page.locator('.catalog-card').first().click();
    await page.getByRole('heading', { name: /Passenger 1 of/ }).waitFor();
    await page
      .getByRole('button', { name: 'Back to terminal', exact: true })
      .click();
    await page
      .getByRole('navigation', { name: 'Game modes', exact: true })
      .getByRole('button', { name: 'Training', exact: true })
      .click();
    await page
      .getByText(
        'Illustrative training fixture only. These invented requirements are not verified travel rules.',
        { exact: true },
      )
      .waitFor();
    await page
      .getByRole('heading', { name: 'Passenger 1 of 8: Ari Vale', exact: true })
      .waitFor();
    await fits(page);
    assert(
      requests.every((url) => url.startsWith(baseURL)),
      'All art, fonts, and game content must be self-hosted',
    );
    assert.deepEqual(errors, []);
    await context.close();
    console.log(
      `${name}: terminal, direct counter entry, shift info, mobile reference ribbon, browser history, resume, completion, history and training passed.`,
    );
  }
  const context = await browser.newContext({
    viewport: { width: 320, height: 740 },
  });
  const page = await context.newPage();
  await page.goto(baseURL);
  await page.getByRole('button', { name: /Today's shift/ }).waitFor();
  await fits(page);
  await context.close();
}
