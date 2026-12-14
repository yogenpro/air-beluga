import assert from 'node:assert/strict';
import type { Browser } from 'playwright';
import { dailyForDate, type ContentLibrary } from '../../src/content/library';
import { playQueue } from './browser-milestone3';

export async function runCorridorBrowserChecks(
  browser: Browser,
  baseURL: string,
  library: ContentLibrary,
) {
  const corridors = library.current.stages.filter(
    (stage) => stage.corridor?.series === 'Weird Corridors',
  );
  assert.equal(corridors.length, 4, 'Expected 4 Weird Corridors shifts');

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
      .getByRole('heading', { name: 'Weird Corridors series', exact: true })
      .waitFor();
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      `${name}: corridors catalog must fit the viewport`,
    );
    if (name === 'desktop') {
      await page.screenshot({
        path: 'test-results/desktop-corridors-catalog.png',
        fullPage: true,
      });
    }

    // Play the South Atlantic & Antarctica shift end-to-end and inspect the Antarctica desk.
    const antarctica = corridors.find(
      (stage) => stage.id === '008-south-atlantic-antarctica',
    )!;
    await page
      .getByRole('button', { name: new RegExp(antarctica.title) })
      .click();
    await playQueue(page, library.current, antarctica.caseIds, {
      afterInspect: async (id) => {
        if (id === 'sa-001' && name === 'desktop') {
          await page.screenshot({
            path: 'test-results/desktop-corridor-antarctica.png',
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
      .getByText('4 of 4 correct · 500 of 500 points.', { exact: true })
      .waitFor();

    // Play the Split-Island Caribbean & France shift to verify ground crossing + EU residence card flip.
    const caribbean = corridors.find(
      (stage) => stage.id === '011-split-island-caribbean',
    )!;
    await page.goto(`${baseURL}/?mode=stage&stage=${caribbean.id}`);
    await playQueue(page, library.current, caribbean.caseIds, {
      afterQuestions: async (id) => {
        if (id === 'car-002') {
          await page
            .getByRole('tab', {
              name: 'residence permit (nl-residence)',
              exact: true,
            })
            .click();
          await page
            .getByRole('button', {
              name: 'Show reverse of nl-residence',
              exact: true,
            })
            .click();
          if (name === 'desktop') {
            await page.screenshot({
              path: 'test-results/desktop-corridor-caribbean-eu-card.png',
              fullPage: true,
            });
          }
        }
      },
    });
    await page
      .getByText('4 of 4 correct · 500 of 500 points.', { exact: true })
      .waitFor();

    const atlasResponse = await context.request.get(
      `${baseURL}/art/documents/issuer-patterns-corridors-v1.webp`,
    );
    assert.equal(atlasResponse.status(), 200);

    // Verify future UTC daily rotation mixes Weird Corridors from 2026-12-15 onward.
    const dailyContext = await browser.newContext({ viewport });
    const dailyPage = await dailyContext.newPage();
    const dailyErrors: string[] = [];
    const dailyHomeRequests: string[] = [];
    dailyPage.on('pageerror', (error) => dailyErrors.push(error.message));
    dailyPage.on('request', (request) => dailyHomeRequests.push(request.url()));
    await dailyPage.clock.install({ time: new Date('2026-12-15T12:00:00Z') });
    await dailyPage.goto(baseURL);
    await dailyPage
      .getByText('HLE / KEF · Polar & sub-Antarctic corridors', { exact: true })
      .waitFor();
    const dailyJsonRequests = dailyHomeRequests.filter((url) =>
      url.endsWith('.json'),
    );
    const expectedJsonCount =
      dailyForDate(library, '2026-12-15')?.content.manifest.contentVersion ===
      library.current.manifest.contentVersion
        ? 2
        : 3;
    assert.equal(
      dailyJsonRequests.length,
      expectedJsonCount,
      `${name}: cold boot on 2026-12-15 should fetch only releases.json, active bundle, and v5 archive if different, got ${dailyJsonRequests.join(', ')}`,
    );

    const polarDaily = dailyForDate(library, '2026-12-15')!;
    await dailyPage.getByRole('button', { name: /Today's shift/ }).click();
    await dailyPage
      .getByRole('heading', {
        name: 'Polar & sub-Antarctic corridors',
        exact: true,
      })
      .waitFor();
    const firstAirport = polarDaily.content.cases.find(
      (item) => item.id === polarDaily.selection.caseIds[0],
    )!.itinerary[0]!.from;
    assert(
      (await dailyPage.locator('.counter-sign').innerText()).includes(
        firstAirport,
      ),
      `${name}: multi-corridor daily counter sign should show active passenger airport ${firstAirport}`,
    );
    await dailyPage
      .getByRole('button', { name: 'Shift info', exact: true })
      .click();
    await dailyPage
      .getByText('HLE · South Atlantic & Antarctica', { exact: true })
      .waitFor();
    await dailyPage
      .getByText('KEF · Arctic Treaty & North Atlantic', { exact: true })
      .waitFor();
    if (name === 'desktop') {
      await dailyPage.screenshot({
        path: 'test-results/desktop-corridor-daily-info.png',
        fullPage: true,
      });
    }
    await dailyPage
      .getByRole('button', { name: 'Back to counter', exact: true })
      .click();
    await playQueue(
      dailyPage,
      polarDaily.content,
      polarDaily.selection.caseIds,
      {
        reload: true,
      },
    );
    await dailyPage
      .getByText('6 of 6 correct · 750 of 750 points.', { exact: true })
      .waitFor();
    await dailyPage.getByText(/Your first daily result is saved/).waitFor();
    await dailyPage
      .getByRole('button', { name: 'Shift history', exact: true })
      .click();
    await dailyPage
      .getByRole('button', {
        name: 'View shift report for 2026-12-15',
        exact: true,
      })
      .click();
    await dailyPage
      .getByText('6 of 6 correct · 750 of 750 points.', { exact: true })
      .waitFor();

    // Check the second paired Weird Corridors daily pool on 2026-12-17.
    await dailyPage.goto(`${baseURL}/?mode=daily&date=2026-12-17`);
    await dailyPage
      .getByRole('heading', { name: 'Remote island corridors', exact: true })
      .waitFor();
    assert(
      await dailyPage.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      `${name}: 2026-12-17 corridor daily must fit viewport`,
    );
    assert.deepEqual(dailyErrors, []);
    await dailyContext.close();

    assert.deepEqual(errors, []);
    await context.close();
    console.log(
      `${name}: Weird Corridors catalog, practice shifts, future daily rotation (2026-12-15 & 2026-12-17), Shift history replay and corridors atlas passed.`,
    );
  }
}
