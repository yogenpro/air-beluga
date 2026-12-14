import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import prettier from 'prettier';
import { validateContent } from '../src/content/validate';
import type { ContentBundle, ContentManifest } from '../src/core/types';
import { getDocumentDesign } from '../src/ui/documentDesigns';
import { buildRuleMatches } from '../src/ui/ruleMatching';
import { renderCoverageLedger } from './lib/case-generator';
import {
  generateWeirdCasesPack,
  WEIRD_CASES_DAILY_BOUNDARY,
  WEIRD_CASES_DATE,
  WEIRD_CASES_RELEASE_VERSION,
} from './lib/weird-cases-blueprints';

const REPO_ROOT = resolve(import.meta.dirname, '..');
const BASE_ARCHIVE_PATH = resolve(
  REPO_ROOT,
  'public/data/releases/weird-corridors-2026-12-09-v5/bundle.json',
);

async function formatFile(filepath: string, content: string): Promise<string> {
  const config = (await prettier.resolveConfig(filepath)) ?? {};
  return prettier.format(content, { ...config, filepath });
}

export async function buildGeneratedArtifacts(): Promise<{
  files: Map<string, string>;
  bundle: ContentBundle;
}> {
  const base = JSON.parse(
    await readFile(BASE_ARCHIVE_PATH, 'utf8'),
  ) as ContentBundle;
  const existingNames = base.cases.map((item) => item.passenger.displayName);
  const pack = generateWeirdCasesPack(existingNames);

  const manifest: ContentManifest = {
    schemaVersion: 1,
    contentVersion: WEIRD_CASES_RELEASE_VERSION,
    scoring: base.manifest.scoring,
    ruleSnapshots: [
      ...base.manifest.ruleSnapshots,
      {
        id: pack.ruleSnapshot.id,
        path: `rules/${pack.ruleSnapshot.id}.json`,
      },
    ],
    cases: [
      ...base.manifest.cases,
      ...pack.cases.map((item) => ({
        id: item.id,
        path: `scenarios/${item.id}.json`,
      })),
    ],
    stages: [
      ...base.manifest.stages,
      ...pack.stages.map((item) => ({
        id: item.id,
        path: `stages/${item.id}.json`,
      })),
    ],
    dailyPools: [
      ...base.manifest.dailyPools,
      ...pack.dailyPools.map((item) => ({
        id: item.id,
        path: `daily/${item.id}.json`,
      })),
    ],
  };

  const merged: ContentBundle = validateContent({
    manifest,
    ruleSnapshots: [...base.ruleSnapshots, pack.ruleSnapshot],
    cases: [...base.cases, ...pack.cases],
    stages: [...base.stages, ...pack.stages],
    dailyPools: [...base.dailyPools, ...pack.dailyPools],
  });

  // Audit visual profiles and observable rule signposting on every generated case.
  for (const item of pack.cases) {
    for (const doc of item.documents) {
      if (!getDocumentDesign(doc)) {
        throw new Error(
          `Missing visual profile for generated document ${item.id}/${doc.id}`,
        );
      }
    }
    const countries = [
      ...new Set(item.itinerary.map((leg) => leg.destinationCountry)),
    ];
    const scoped = pack.ruleSnapshot.rules.filter(
      (rule) =>
        rule.scope.departureAirports.includes(item.itinerary[0]!.from) &&
        (!rule.jurisdictionCountry ||
          countries.includes(rule.jurisdictionCountry)) &&
        rule.scope.destinationCountries.includes(
          item.itinerary.at(-1)!.destinationCountry,
        ) &&
        item.itinerary
          .slice(0, -1)
          .every((leg) =>
            rule.scope.transitCountries.includes(leg.destinationCountry),
          ),
    );
    const initialDocs = item.documents.filter((doc) =>
      item.initiallyPresentedDocumentIds.includes(doc.id),
    );
    const matches = buildRuleMatches(
      {
        passenger: item.passenger,
        itinerary: item.itinerary,
        documents: initialDocs,
        historical: false,
        hasTestingRequirement: false,
      },
      scoped,
    );
    if (!item.ruleIds.some((ruleId) => matches.has(ruleId))) {
      throw new Error(
        `Observable signposting audit failed for generated case ${item.id}: none of [${item.ruleIds.join(', ')}] matched initial facts`,
      );
    }
  }

  const rawFiles = new Map<string, string>();
  const addJson = (relPath: string, data: unknown) => {
    rawFiles.set(relPath, JSON.stringify(data, null, 2) + '\n');
  };

  addJson(`public/data/rules/${pack.ruleSnapshot.id}.json`, pack.ruleSnapshot);
  for (const item of pack.cases) {
    addJson(`public/data/scenarios/${item.id}.json`, item);
  }
  for (const stage of pack.stages) {
    addJson(`public/data/stages/${stage.id}.json`, stage);
  }
  for (const pool of pack.dailyPools) {
    addJson(`public/data/daily/${pool.id}.json`, pool);
  }
  addJson('public/data/manifest.json', manifest);
  rawFiles.set(
    'docs/content-review-weird-cases-2026-12-14.md',
    renderCoverageLedger(
      pack,
      WEIRD_CASES_DATE,
      WEIRD_CASES_RELEASE_VERSION,
      WEIRD_CASES_DAILY_BOUNDARY,
    ),
  );

  const files = new Map<string, string>();
  for (const [relPath, content] of rawFiles) {
    const absPath = resolve(REPO_ROOT, relPath);
    files.set(relPath, await formatFile(absPath, content));
  }
  return { files, bundle: merged };
}

async function main() {
  const checkOnly = process.argv.includes('--check');
  const { files, bundle } = await buildGeneratedArtifacts();

  if (checkOnly) {
    const drifted: string[] = [];
    for (const [relPath, expected] of files) {
      const absPath = resolve(REPO_ROOT, relPath);
      try {
        const actual = await readFile(absPath, 'utf8');
        if (actual !== expected) drifted.push(relPath);
      } catch {
        drifted.push(`${relPath} (missing)`);
      }
    }
    if (drifted.length > 0) {
      throw new Error(
        `Generated content drift detected in ${drifted.length} file(s):\n- ${drifted.join('\n- ')}`,
      );
    }
    console.log(
      `Verified ${files.size} generated parametric files match blueprints (${bundle.cases.length} total cases).`,
    );
    return;
  }

  for (const [relPath, content] of files) {
    const absPath = resolve(REPO_ROOT, relPath);
    await mkdir(dirname(absPath), { recursive: true });
    await writeFile(absPath, content, 'utf8');
  }
  console.log(
    `Generated ${files.size} files for ${bundle.manifest.contentVersion}: ${bundle.cases.length} total cases, ${bundle.stages.length} stages, ${bundle.dailyPools.length} daily pools.`,
  );
}

if (
  process.argv[1] &&
  resolve(process.argv[1]) === resolve(import.meta.filename)
) {
  await main();
}
