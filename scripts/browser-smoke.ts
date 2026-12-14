import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium, type Page } from 'playwright';
import { preview } from 'vite';
import { loadContentFromDisk } from './lib/content';
import { validateLibraryFromDisk } from './lib/releases';
import { runMilestone3BrowserChecks } from './lib/browser-milestone3';
import { runUiBrowserChecks } from './lib/browser-ui';
import { runDocumentBrowserChecks } from './lib/browser-documents';
import { runHistoricalBrowserChecks } from './lib/browser-historical';
import { runNetworkBrowserChecks } from './lib/browser-networks';
import { runCorridorBrowserChecks } from './lib/browser-corridors';
import { runWeirdCasesBrowserChecks } from './lib/browser-weird-cases';
import { runDocumentArtBrowserChecks } from './lib/browser-art';
import { runPortraitBrowserChecks } from './lib/browser-portraits';

// Test the production static build, not a backend or a browser simulation.
const browser = await chromium.launch();
const server = await preview({
  preview: { host: '127.0.0.1', port: 0, strictPort: true },
}).catch(async (error: unknown) => {
  await browser.close();
  throw error;
});
const address = server.httpServer.address();
assert(address && typeof address !== 'string');
const baseURL = `http://127.0.0.1:${address.port}`;
const key = 'air-beluga:progress:001-sfo';

async function visible(page: Page, text: string) {
  await page.getByText(text, { exact: true }).waitFor({ state: 'visible' });
}
async function decision(page: Page, label: string, last = false) {
  await page.getByRole('button', { name: label, exact: true }).click();
  await page
    .getByRole('heading', { name: 'Decision feedback', exact: true })
    .waitFor();
  await visible(page, 'Correct');
  assert.equal(
    await page.getByRole('button', { name: label, exact: true }).isDisabled(),
    true,
  );
  await page
    .getByRole('button', {
      name: last ? 'View shift report' : 'Next passenger',
      exact: true,
    })
    .click();
}
async function noOverflow(page: Page) {
  assert.equal(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
    true,
    'Page must fit the viewport',
  );
}

try {
  await mkdir('test-results', { recursive: true });
  for (const [name, viewport] of [
    ['desktop', { width: 1280, height: 900 }],
    ['mobile', { width: 390, height: 844 }],
  ] as const) {
    const context = await browser.newContext({ viewport });
    const page = await context.newPage();
    const errors: string[] = [];
    const requests: { url: string; method: string }[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('request', (request) =>
      requests.push({ url: request.url(), method: request.method() }),
    );
    await page.goto(`${baseURL}/?mode=stage&stage=001-sfo`);
    await page
      .getByRole('heading', { name: 'Passenger 1 of 8: Ari Vale', exact: true })
      .waitFor();
    // Primary document is immediately face-up on the counter without extra click friction.
    await page.locator('#document-passport').waitFor({ state: 'visible' });
    // Verify zero interactive buttons sit inside aria-hidden containers.
    assert.equal(
      await page.locator('[aria-hidden="true"] button').count(),
      0,
      'No interactive buttons may be wrapped in aria-hidden',
    );
    // Switch to the second presented document via its tab.
    await page.getByRole('tab', { name: 'visa (visa)', exact: true }).click();
    await page.locator('#document-visa').waitFor({ state: 'visible' });
    // Clickable fact lookup cross-references straight into the Travel reference.
    await page
      .getByRole('button', {
        name: 'Look up travel rules for XZ · State XZ',
        exact: true,
      })
      .click();
    await page
      .getByText(/Invented exercise rule: fictional XZ visitors/)
      .waitFor({ state: 'visible' });
    await page.getByRole('button', { name: /Show all/ }).click();
    await page
      .getByLabel('Search rules', { exact: true })
      .fill('visitor permission');
    await page
      .getByRole('button', { name: /Training visitor permission/ })
      .click();
    await page
      .getByText(/Invented exercise rule: fictional XZ visitors/)
      .waitFor({ state: 'visible' });
    if (name === 'mobile') {
      await page
        .getByRole('button', { name: 'Passenger', exact: true })
        .click();
    }
    // Verify desktop Travel Reference stays sticky while scrolling down to decisions.
    if (name === 'desktop') {
      await page.locator('.decision-panel').scrollIntoViewIfNeeded();
      const refBottom = await page
        .locator('#reference-pane')
        .evaluate((el) => el.getBoundingClientRect().bottom);
      assert(
        refBottom > 100,
        `Desktop Travel reference must stay sticky in view (bottom=${refBottom})`,
      );
    }
    await noOverflow(page);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({
      path: `test-results/${name}-desk.png`,
      fullPage: true,
    });
    await page.getByRole('button', { name: 'Check in', exact: true }).focus();
    await page.keyboard.press('Enter');
    await visible(page, 'Correct');
    await page.reload();
    await page
      .getByRole('heading', { name: 'Decision feedback', exact: true })
      .waitFor();
    await visible(page, 'Your saved progress has been restored.');
    await page
      .getByRole('button', { name: 'Next passenger', exact: true })
      .click();
    await page
      .getByRole('heading', { name: 'Passenger 2 of 8: Bo Reed', exact: true })
      .waitFor();
    assert.equal(
      await page.getByRole('tab', { name: 'visa (visa)', exact: true }).count(),
      0,
      'Hidden visa must not appear',
    );
    await page
      .getByRole('button', { name: 'Ask for destination visa', exact: true })
      .click();
    await visible(page, 'Here is my training visitor visa.');
    // Newly revealed visa appears automatically in the counter tray & inline response jump.
    await page
      .getByRole('tab', { name: 'visa (visa)', exact: true })
      .waitFor({ state: 'visible' });
    await page.locator('#document-visa').waitFor({ state: 'visible' });
    await page.reload();
    await visible(page, 'Here is my training visitor visa.');
    assert.equal(
      await page
        .getByRole('button', {
          name: 'Ask for destination visa · Asked',
          exact: true,
        })
        .isDisabled(),
      true,
    );
    await page
      .getByRole('tab', { name: 'visa (visa)', exact: true })
      .waitFor({ state: 'visible' });
    const requestCount = requests.length;
    await context.setOffline(true);
    await decision(page, 'Check in');
    await decision(page, 'Deny');
    await page
      .getByRole('button', {
        name: 'Ask for a visa or residence permit',
        exact: true,
      })
      .click();
    await decision(page, 'Deny');
    await page
      .getByRole('button', { name: 'Ask for residence permit', exact: true })
      .click();
    await decision(page, 'Check in');
    await page
      .getByRole('button', {
        name: 'Ask about the manual-review status',
        exact: true,
      })
      .click();
    await decision(page, 'Escalate');
    await page
      .getByRole('button', { name: 'Ask for onward ticket', exact: true })
      .click();
    await decision(page, 'Check in');
    await page
      .getByRole('button', { name: 'Ask for second passport', exact: true })
      .click();
    await decision(page, 'Check in', true);
    await page
      .getByRole('heading', { name: 'Shift complete', exact: true })
      .waitFor();
    await visible(page, '8 of 8 correct · 1000 of 1000 points.');
    await noOverflow(page);
    assert.equal(
      requests.length,
      requestCount,
      'Playing the stage must make zero network requests',
    );
    assert.deepEqual(errors, [], 'No browser errors');
    assert(
      requests.every(
        (request) =>
          request.method === 'GET' &&
          request.url.startsWith(baseURL) &&
          !request.url.includes('/api/'),
      ),
      'Only local static assets may load',
    );
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({
      path: `test-results/${name}-summary.png`,
      fullPage: true,
    });
    await context.setOffline(false);
    await page.reload();
    await page
      .getByRole('heading', { name: 'Shift complete', exact: true })
      .waitFor();
    await visible(page, '8 of 8 correct · 1000 of 1000 points.');
    await page.getByRole('button', { name: 'Play again', exact: true }).click();
    await page
      .getByRole('heading', { name: 'Passenger 1 of 8: Ari Vale', exact: true })
      .waitFor();
    // Verify Restart -> Keep playing manages focus cleanly instead of dropping to body.
    await page.getByRole('button', { name: 'Restart', exact: true }).click();
    assert.equal(
      await page.evaluate(() => document.activeElement?.textContent?.trim()),
      'Keep playing',
      'Restart confirmation must move focus into the confirmation controls',
    );
    await page
      .getByRole('button', { name: 'Keep playing', exact: true })
      .click();
    assert.equal(
      await page.evaluate(() => document.activeElement?.textContent?.trim()),
      'Restart',
      'Closing restart confirmation must return focus to Restart',
    );
    await page.evaluate((storageKey) => {
      const record = JSON.parse(localStorage.getItem(storageKey)!);
      record.storageVersion = 999;
      localStorage.setItem(storageKey, JSON.stringify(record));
    }, key);
    await page.reload();
    await visible(
      page,
      'Your saved progress uses an incompatible version. You can start a new shift.',
    );
    await page
      .getByRole('button', { name: 'Start shift', exact: true })
      .waitFor();
    await page.evaluate(
      (storageKey) => localStorage.setItem(storageKey, '{bad-json'),
      key,
    );
    await page.reload();
    await visible(
      page,
      'Your saved progress could not be read. You can start a new shift.',
    );
    await context.close();
    console.log(
      `${name}: complete stage, direct counter entry, sticky manual, fact lookup, focus return, offline play, resume, restart, incompatible/corrupt saves passed.`,
    );
  }

  const blocked = await browser.newContext();
  await blocked.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new DOMException('Storage blocked', 'SecurityError');
      },
    });
  });
  const page = await blocked.newPage();
  await page.goto(`${baseURL}/?mode=stage&stage=001-sfo`);
  await visible(
    page,
    'Saving is unavailable in this browser. You can still play while this page stays open.',
  );
  await decision(page, 'Check in');
  await blocked.close();

  const premature = await browser.newContext();
  const prematurePage = await premature.newPage();
  await prematurePage.goto(`${baseURL}/?mode=stage&stage=001-sfo`);
  await decision(prematurePage, 'Check in');
  await prematurePage
    .getByRole('button', { name: 'Check in', exact: true })
    .click();
  await visible(prematurePage, 'Incorrect');
  await visible(prematurePage, 'Missing presented evidence: visa.');
  await visible(prematurePage, 'Required inquiries: Ask for destination visa.');
  await visible(prematurePage, 'Score: 125 / 1000');
  await prematurePage.reload();
  await visible(prematurePage, 'Incorrect');
  await prematurePage
    .getByRole('button', { name: 'Next passenger', exact: true })
    .click();
  await prematurePage
    .getByRole('button', { name: 'Restart', exact: true })
    .click();
  await prematurePage
    .getByRole('button', { name: 'Restart shift', exact: true })
    .click();
  await prematurePage
    .getByRole('heading', { name: 'Passenger 1 of 8: Ari Vale', exact: true })
    .waitFor();
  await visible(prematurePage, 'Score: 0 / 1000');
  await premature.close();

  const failure = await browser.newContext();
  await failure.route('**/data/releases.json', (route) =>
    route.fulfill({ status: 503, body: 'Unavailable' }),
  );
  const failedPage = await failure.newPage();
  await failedPage.goto(`${baseURL}/?mode=stage&stage=001-sfo`);
  await failedPage
    .getByRole('heading', {
      name: 'Unable to load training content',
      exact: true,
    })
    .waitFor();
  await failure.unroute('**/data/releases.json');
  await failedPage
    .getByRole('button', { name: 'Retry loading', exact: true })
    .click();
  await failedPage
    .getByRole('heading', { name: 'Passenger 1 of 8: Ari Vale', exact: true })
    .waitFor();
  await failure.close();
  await runMilestone3BrowserChecks(
    browser,
    baseURL,
    await loadContentFromDisk(),
    await validateLibraryFromDisk(),
  );
  await runUiBrowserChecks(browser, baseURL, await validateLibraryFromDisk());
  await runDocumentBrowserChecks(
    browser,
    baseURL,
    await validateLibraryFromDisk(),
  );
  await runHistoricalBrowserChecks(
    browser,
    baseURL,
    await validateLibraryFromDisk(),
  );
  await runNetworkBrowserChecks(
    browser,
    baseURL,
    await validateLibraryFromDisk(),
  );
  await runCorridorBrowserChecks(
    browser,
    baseURL,
    await validateLibraryFromDisk(),
  );
  await runWeirdCasesBrowserChecks(
    browser,
    baseURL,
    await validateLibraryFromDisk(),
  );
  await runDocumentArtBrowserChecks(
    browser,
    baseURL,
    await validateLibraryFromDisk(),
  );
  await runPortraitBrowserChecks(
    browser,
    baseURL,
    await validateLibraryFromDisk(),
  );
  console.log(
    'Premature feedback, restart, blocked storage and failed-content retry passed. Milestones 2 and 3 browser acceptance passed.',
  );
} finally {
  await browser.close();
  await new Promise<void>((resolve, reject) =>
    server.httpServer.close((error) => (error ? reject(error) : resolve())),
  );
}
