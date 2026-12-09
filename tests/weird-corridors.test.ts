import { describe, expect, it } from 'vitest';
import { loadContentFromDisk } from '../scripts/lib/content';
import { validateLibraryFromDisk } from '../scripts/lib/releases';
import {
  createStageSession,
  getPassengerView,
  reduceSession,
} from '../src/core/engine';
import type { Decision } from '../src/core/types';

const content = await loadContentFromDisk();
const library = await validateLibraryFromDisk();
const corridorStages = content.stages.filter((stage) => stage.corridor);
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
});
