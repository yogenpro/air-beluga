import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { buildGeneratedArtifacts } from '../scripts/generate-cases';
import { loadContentFromDisk } from '../scripts/lib/content';
import { validateLibraryFromDisk } from '../scripts/lib/releases';
import { dailyForDate } from '../src/content/library';
import { utcDate } from '../src/core/daily';
import {
  createDailySession,
  createStageSession,
  getPassengerView,
  reduceSession,
} from '../src/core/engine';
import type { Decision } from '../src/core/types';

const REPO_ROOT = resolve(import.meta.dirname, '..');
const content = await loadContentFromDisk();
const library = await validateLibraryFromDisk();
const weirdCaseStages = content.stages.filter(
  (stage) => stage.corridor?.series === 'Weird Cases',
);
const weirdCases = content.cases.filter((item) =>
  /^(trn|doc|brd)-/.test(item.id),
);

function singleCaseSession(caseId: string) {
  const item = weirdCases.find((entry) => entry.id === caseId)!;
  const stage = weirdCaseStages.find(
    (entry) => entry.departureAirport === item.itinerary[0]!.from,
  )!;
  return createStageSession(
    { ...content, stages: [{ ...stage, caseIds: [caseId] }] },
    stage.id,
  );
}

describe('Weird Cases parametric generator & 48-case catalog', () => {
  it('stays byte-exact with the deterministic parametric generator (zero drift)', async () => {
    const { files } = await buildGeneratedArtifacts();
    expect(files.size).toBe(57);
    for (const [relPath, expected] of files) {
      const actual = await readFile(resolve(REPO_ROOT, relPath), 'utf8');
      expect(actual, `Drift detected in ${relPath}`).toBe(expected);
    }
  });

  it('ships 3 non-island themes with 16 unique cases each, preserves v5 archive, and avoids duplicate passenger names', () => {
    expect(
      weirdCaseStages.map((stage) => [
        stage.id,
        stage.departureAirport,
        stage.caseIds.length,
      ]),
    ).toEqual([
      ['012-transit-zone-nightmares', 'SIN', 8],
      ['013-paper-traps-and-dual-citizenship', 'YYZ', 8],
      ['014-split-borders-and-enclaves', 'LGW', 8],
    ]);
    expect(weirdCases).toHaveLength(48);

    // Every generated case has a unique name with zero overlap against v5 cases.
    const v5 = library.versions['weird-corridors-2026-12-09-v5']!;
    const v5Names = new Set(
      v5.cases.map((item) => item.passenger.displayName.toLowerCase()),
    );
    const weirdNames = weirdCases.map((item) =>
      item.passenger.displayName.toLowerCase(),
    );
    expect(new Set(weirdNames).size).toBe(48);
    expect(weirdNames.some((name) => v5Names.has(name))).toBe(false);

    // Each theme yields 4 CHECK_IN, 8 DENY, 4 ESCALATE (25% / 75% challenge split).
    for (const prefix of ['trn-', 'doc-', 'brd-'] as const) {
      const group = weirdCases.filter((item) => item.id.startsWith(prefix));
      expect(group).toHaveLength(16);
      expect(
        group.filter((item) => item.resolution.expectedDecision === 'CHECK_IN'),
      ).toHaveLength(4);
      expect(
        group.filter((item) => item.resolution.expectedDecision === 'DENY'),
      ).toHaveLength(8);
      expect(
        group.filter((item) => item.resolution.expectedDecision === 'ESCALATE'),
      ).toHaveLength(4);
      for (const esc of group.filter(
        (item) => item.resolution.expectedDecision === 'ESCALATE',
      )) {
        expect(
          esc.assumptions!.some((text) =>
            text.toLowerCase().includes('fictional carrier policy'),
          ),
        ).toBe(true);
      }
    }

    // Strict prefix preservation of published weird-corridors-2026-12-09-v5 archive.
    expect(content.cases.slice(0, v5.cases.length)).toEqual(v5.cases);
    expect(content.stages.slice(0, v5.stages.length)).toEqual(v5.stages);
    expect(content.ruleSnapshots.slice(0, v5.ruleSnapshots.length)).toEqual(
      v5.ruleSnapshots,
    );
    expect(content.dailyPools.slice(0, v5.dailyPools.length)).toEqual(
      v5.dailyPools,
    );
  });

  it.each(
    weirdCases.map(
      (item) => [item.id, item.resolution.expectedDecision] as const,
    ),
  )(
    'solves %s with 125/125 on %s and catches premature or wrong decisions',
    (caseId, expectedDecision) => {
      const item = weirdCases.find((entry) => entry.id === caseId)!;
      const path = item.resolution.paths[0]!;
      let session = singleCaseSession(caseId);
      for (const questionId of path.requiredQuestionIds) {
        session = reduceSession(
          session,
          { type: 'ASK_QUESTION', questionId },
          content,
        );
      }
      for (const documentId of path.requiredDocumentIds) {
        session = reduceSession(
          session,
          { type: 'INSPECT_DOCUMENT', documentId },
          content,
        );
      }
      session = reduceSession(
        session,
        { type: 'SUBMIT_DECISION', decision: expectedDecision },
        content,
      );
      expect(session.results[0]!.correct).toBe(true);
      expect(session.results[0]!.score.total).toBe(125);

      if (path.requiredQuestionIds.length > 0) {
        const premature = reduceSession(
          singleCaseSession(caseId),
          { type: 'SUBMIT_DECISION', decision: expectedDecision },
          content,
        );
        expect(premature.results[0]!.missingQuestionIds.length).toBeGreaterThan(
          0,
        );
        expect(premature.results[0]!.score.inquiry).toBe(0);
      }

      const wrongDecision: Decision =
        expectedDecision === 'CHECK_IN' ? 'DENY' : 'CHECK_IN';
      const wrong = reduceSession(
        singleCaseSession(caseId),
        { type: 'SUBMIT_DECISION', decision: wrongDecision },
        content,
      );
      expect(wrong.results[0]!.correct).toBe(false);
      expect(wrong.results[0]!.score.decision).toBe(0);

      const view = getPassengerView(singleCaseSession(caseId), content);
      expect(view.documents.length).toBeGreaterThan(0);
    },
  );
});

describe('future UTC 8-pool daily rotation starting 2026-12-20', () => {
  it('keeps 2026-12-15..2026-12-19 pinned to v5 and begins the 8-pool v6 rotation on 2026-12-20', () => {
    expect(
      dailyForDate(library, '2026-12-19')!.content.manifest.contentVersion,
    ).toBe('weird-corridors-2026-12-09-v5');
    expect(
      [
        '2026-12-20',
        '2026-12-21',
        '2026-12-22',
        '2026-12-23',
        '2026-12-24',
        '2026-12-25',
        '2026-12-26',
        '2026-12-27',
        '2026-12-28',
      ].map((date) => dailyForDate(library, date)!.selection.poolId),
    ).toEqual([
      'transit-nightmares-pool-v1',
      'ana-network-pool-v1',
      'paper-traps-pool-v1',
      'polar-corridors-pool-v1',
      'split-borders-pool-v1',
      'cx-network-pool-v1',
      'island-corridors-pool-v1',
      'sq-network-pool-v1',
      'transit-nightmares-pool-v1',
    ]);
  });

  it('rotates all 8 pools evenly over 368 UTC days (46 each), covering all 88 daily cases with high subset variety', () => {
    const counts = new Map<string, number>();
    const subsets = new Map<string, Set<string>>();
    const seenCases = new Set<string>();
    let lastPool = '';
    const random = vi.spyOn(Math, 'random').mockImplementation(() => {
      throw new Error('Unseeded random');
    });
    try {
      for (let day = 0; day < 368; day++) {
        const date = utcDate(new Date(Date.UTC(2026, 11, 20 + day)));
        const daily = dailyForDate(library, date)!;
        expect(daily.content.manifest.contentVersion).toBe(
          'weird-cases-2026-12-14-v6',
        );
        expect(daily.selection.poolId).not.toBe(lastPool);
        lastPool = daily.selection.poolId;

        const selected = daily.selection.caseIds.map(
          (id) => daily.content.cases.find((item) => item.id === id)!,
        );
        expect(selected).toHaveLength(6);
        expect(new Set(selected.map((item) => item.id)).size).toBe(6);

        const checkIns = selected.filter(
          (item) => item.resolution.expectedDecision === 'CHECK_IN',
        ).length;
        const denies = selected.filter(
          (item) => item.resolution.expectedDecision === 'DENY',
        ).length;
        const escalates = selected.filter(
          (item) => item.resolution.expectedDecision === 'ESCALATE',
        ).length;
        expect(checkIns).toBeGreaterThanOrEqual(1);
        expect(checkIns).toBeLessThanOrEqual(2);
        expect(denies + escalates).toBeGreaterThanOrEqual(4);

        if (
          [
            'transit-nightmares-pool-v1',
            'paper-traps-pool-v1',
            'split-borders-pool-v1',
          ].includes(daily.selection.poolId)
        ) {
          expect(denies).toBeGreaterThanOrEqual(2);
          expect(escalates).toBeGreaterThanOrEqual(1);
        }

        expect(
          createDailySession(daily.content, daily.selection).caseIds,
        ).toEqual(daily.selection.caseIds);
        counts.set(
          daily.selection.poolId,
          (counts.get(daily.selection.poolId) ?? 0) + 1,
        );
        const variants =
          subsets.get(daily.selection.poolId) ?? new Set<string>();
        variants.add([...daily.selection.caseIds].sort().join(','));
        subsets.set(daily.selection.poolId, variants);
        selected.forEach((item) => seenCases.add(item.id));
      }
    } finally {
      random.mockRestore();
    }

    expect([...counts.values()]).toEqual([46, 46, 46, 46, 46, 46, 46, 46]);
    expect(seenCases.size).toBe(88);
    for (const poolId of [
      'transit-nightmares-pool-v1',
      'paper-traps-pool-v1',
      'split-borders-pool-v1',
    ]) {
      expect(subsets.get(poolId)!.size).toBeGreaterThanOrEqual(30);
    }
  });
});
