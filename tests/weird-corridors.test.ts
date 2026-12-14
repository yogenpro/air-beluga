import { describe, expect, it, vi } from 'vitest';
import { loadContentFromDisk } from '../scripts/lib/content';
import { validateLibraryFromDisk } from '../scripts/lib/releases';
import { dailyForDate } from '../src/content/library';
import { validateContent } from '../src/content/validate';
import { utcDate } from '../src/core/daily';
import {
  createDailySession,
  createStageSession,
  getPassengerView,
  reduceSession,
} from '../src/core/engine';
import type { Decision } from '../src/core/types';

const content = await loadContentFromDisk();
const library = await validateLibraryFromDisk();
const corridorStages = content.stages.filter(
  (stage) => stage.corridor?.series === 'Weird Corridors',
);
const corridorCases = content.cases.filter((item) =>
  /^(sa|arc|pac|car)-/.test(item.id),
);

const expectedOutcomes: Record<string, Decision> = {
  'sa-001': 'CHECK_IN',
  'sa-002': 'DENY',
  'sa-003': 'DENY',
  'sa-004': 'ESCALATE',
  'arc-001': 'DENY',
  'arc-002': 'CHECK_IN',
  'arc-003': 'DENY',
  'arc-004': 'ESCALATE',
  'pac-001': 'CHECK_IN',
  'pac-002': 'DENY',
  'pac-003': 'DENY',
  'pac-004': 'ESCALATE',
  'car-001': 'DENY',
  'car-002': 'CHECK_IN',
  'car-003': 'DENY',
  'car-004': 'ESCALATE',
};

function singleCaseSession(caseId: string) {
  const stage = corridorStages.find((item) => item.caseIds.includes(caseId))!;
  return createStageSession(
    { ...content, stages: [{ ...stage, caseIds: [caseId] }] },
    stage.id,
  );
}

describe('Weird Corridors multi-shift series', () => {
  it('ships four remote island corridors with balanced DENY/ESCALATE challenge ratios and preserves v4 archive', () => {
    expect(corridorStages.map((s) => [s.id, s.departureAirport])).toEqual([
      ['008-south-atlantic-antarctica', 'HLE'],
      ['009-arctic-treaty-corridor', 'KEF'],
      ['010-pacific-island-hopper', 'ROR'],
      ['011-split-island-caribbean', 'SAB'],
    ]);
    expect(corridorCases).toHaveLength(16);

    for (const stage of corridorStages) {
      expect(stage.corridor?.series).toBe('Weird Corridors');
      expect(stage.caseIds).toHaveLength(4);
      const outcomes = stage.caseIds.map(
        (id) =>
          corridorCases.find((item) => item.id === id)!.resolution
            .expectedDecision,
      );
      expect(outcomes.filter((d) => d === 'CHECK_IN')).toHaveLength(1);
      expect(outcomes.filter((d) => d === 'DENY')).toHaveLength(2);
      expect(outcomes.filter((d) => d === 'ESCALATE')).toHaveLength(1);
    }

    const v4 = library.versions['airline-networks-2026-11-03-v4']!;
    expect(content.cases.slice(0, v4.cases.length)).toEqual(v4.cases);
    expect(content.stages.slice(0, v4.stages.length)).toEqual(v4.stages);
    expect(content.ruleSnapshots.slice(0, v4.ruleSnapshots.length)).toEqual(
      v4.ruleSnapshots,
    );
  });

  it.each(Object.entries(expectedOutcomes))(
    'resolves %s with full points on %s and catches premature or wrong calls',
    (caseId, expectedDecision) => {
      const item = corridorCases.find((entry) => entry.id === caseId)!;
      expect(item.resolution.expectedDecision).toBe(expectedDecision);

      // Complete valid path yields full 125 points.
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

      // Premature decision before required inquiries fails inquiry credit.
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

      // Wrong disposition scores zero decision points.
      const wrongDecision: Decision =
        expectedDecision === 'CHECK_IN' ? 'DENY' : 'CHECK_IN';
      const wrong = reduceSession(
        singleCaseSession(caseId),
        { type: 'SUBMIT_DECISION', decision: wrongDecision },
        content,
      );
      expect(wrong.results[0]!.correct).toBe(false);
      expect(wrong.results[0]!.score.decision).toBe(0);

      // Player view exposes initial documents and itinerary cleanly.
      const view = getPassengerView(singleCaseSession(caseId), content);
      expect(view.documents.length).toBeGreaterThan(0);
    },
  );

  it('validates multi-stage corridor pool links strictly', () => {
    for (const mutation of [
      'both-stage-fields',
      'unknown-stage',
      'outside-stage',
    ] as const) {
      const copy = structuredClone(content);
      const pool = copy.dailyPools.find(
        (item) => item.id === 'polar-corridors-pool-v1',
      )!;
      if (mutation === 'both-stage-fields') {
        pool.stageId = '008-south-atlantic-antarctica';
      }
      if (mutation === 'unknown-stage') {
        pool.stageIds = ['008-south-atlantic-antarctica', 'unknown-corridor'];
      }
      if (mutation === 'outside-stage') {
        pool.stageIds = [
          '010-pacific-island-hopper',
          '011-split-island-caribbean',
        ];
      }
      expect(() => validateContent(copy)).toThrow();
    }
  });
});

describe('future UTC daily rotation with Weird Corridors', () => {
  it('keeps all dailies through 2026-12-14 pinned to v4 and mixes Weird Corridors from 2026-12-15 through 2026-12-19', () => {
    expect(
      dailyForDate(library, '2026-12-14')!.content.manifest.contentVersion,
    ).toBe('airline-networks-2026-11-03-v4');
    expect(
      [
        '2026-12-15',
        '2026-12-16',
        '2026-12-17',
        '2026-12-18',
        '2026-12-19',
      ].map((date) => dailyForDate(library, date)!.selection.poolId),
    ).toEqual([
      'polar-corridors-pool-v1',
      'ana-network-pool-v1',
      'island-corridors-pool-v1',
      'cx-network-pool-v1',
      'sq-network-pool-v1',
    ]);
  });

  it('rotates all five desks evenly over 365 UTC days with balanced challenge queues', () => {
    const v5OnlyLibrary = {
      ...library,
      index: {
        ...library.index,
        dailySchedule: library.index.dailySchedule.filter(
          (entry) => entry.from <= '2026-12-15',
        ),
      },
    };
    const counts = new Map<string, number>();
    const subsets = new Map<string, Set<string>>();
    const seenCases = new Set<string>();
    let lastPool = '';
    const random = vi.spyOn(Math, 'random').mockImplementation(() => {
      throw new Error('Unseeded random');
    });
    try {
      for (let day = 0; day < 365; day++) {
        const date = utcDate(new Date(Date.UTC(2026, 11, 15 + day)));
        const daily = dailyForDate(v5OnlyLibrary, date)!;
        if (date <= '2026-12-19') {
          expect(dailyForDate(library, date)!.selection).toEqual(
            daily.selection,
          );
        }
        expect(daily.content.manifest.contentVersion).toBe(
          'weird-corridors-2026-12-09-v5',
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

        if (daily.selection.poolId === 'polar-corridors-pool-v1') {
          expect(
            selected.filter((item) => item.id.startsWith('sa-')).length,
          ).toBeGreaterThanOrEqual(2);
          expect(
            selected.filter((item) => item.id.startsWith('arc-')).length,
          ).toBeGreaterThanOrEqual(2);
        }
        if (daily.selection.poolId === 'island-corridors-pool-v1') {
          expect(
            selected.filter((item) => item.id.startsWith('pac-')).length,
          ).toBeGreaterThanOrEqual(2);
          expect(
            selected.filter((item) => item.id.startsWith('car-')).length,
          ).toBeGreaterThanOrEqual(2);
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

    expect([...counts.values()]).toEqual([73, 73, 73, 73, 73]);
    expect(seenCases.size).toBe(40);
    expect([...subsets.values()].every((values) => values.size >= 10)).toBe(
      true,
    );
  });
});
