import assert from 'node:assert/strict';
import type { Browser } from 'playwright';
import type { ContentLibrary } from '../../src/content/library';
import { playQueue } from './browser-milestone3';

export async function runCorridorBrowserChecks(
  browser: Browser,
  baseURL: string,
  library: ContentLibrary,
) {
  const corridors = library.current.stages.filter((stage) => stage.corridor);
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
    assert.deepEqual(errors, []);
    await context.close();
    console.log(
      `${name}: Weird Corridors catalog, South Atlantic -> Antarctica shift, Split-Island ground transfer, EU residence card flip and corridors atlas passed.`,
    );
  }
}
