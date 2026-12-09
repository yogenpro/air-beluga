import { describe, expect, it } from 'vitest';
import { loadContentFromDisk } from '../scripts/lib/content';
import { createStageSession, getPassengerView } from '../src/core/engine';
import { isNarratorClue } from '../src/ui/labels';
import {
  buildRuleMatches,
  documentAttributeLookups,
  legLookup,
  matchesLookupFilter,
  nationalityLookup,
  residenceLookup,
} from '../src/ui/ruleMatching';

const content = await loadContentFromDisk();

describe('observable rule signposting', () => {
  it('surfaces Canadian PR rules at the top for a returning Canadian permanent resident without reading case.ruleIds', () => {
    const item = content.cases.find((entry) => entry.id === 'ca-011')!;
    const snapshot = content.ruleSnapshots.find(
      (entry) => entry.id === item.ruleSnapshotId,
    )!;
    const matches = buildRuleMatches(
      {
        passenger: item.passenger,
        itinerary: item.itinerary,
        documents: item.documents.filter((doc) =>
          item.initiallyPresentedDocumentIds.includes(doc.id),
        ),
        historical: false,
        hasTestingRequirement: false,
      },
      snapshot.rules,
    );
    expect(matches.has('ca-canadian-pr')).toBe(true);
    expect(matches.has('ca-prtd')).toBe(true);
    expect(matches.has('ca-us-citizen')).toBe(false);
    expect(matches.has('ca-eta-nationals')).toBe(false);
  });

  it('filters to Tokyo transfer rules when clicking the NRT-HND ground transfer badge', () => {
    const item = content.cases.find((entry) => entry.id === 'ana-003')!;
    const snapshot = content.ruleSnapshots.find(
      (entry) => entry.id === item.ruleSnapshotId,
    )!;
    const groundLegIndex = item.itinerary.findIndex(
      (leg) => leg.transportMode === 'GROUND',
    );
    const filter = legLookup(item.itinerary[groundLegIndex]!, groundLegIndex);
    const matchedIds = snapshot.rules
      .filter((rule) => matchesLookupFilter(rule, filter))
      .map((rule) => rule.id);
    expect(matchedIds).toContain('net-jp-transit');
    expect(matchedIds).toContain('net-jp-entry');
    expect(matchedIds).not.toContain('net-sg-entry');
  });

  it('surfaces Romania electronic-passport guidance from observable passport attributes', () => {
    const item = content.cases.find((entry) => entry.id === 'ca-021')!;
    const snapshot = content.ruleSnapshots.find(
      (entry) => entry.id === item.ruleSnapshotId,
    )!;
    const passport = item.documents.find((doc) => doc.type === 'PASSPORT')!;
    const lookups = documentAttributeLookups(passport);
    expect(lookups.some((chip) => chip.label === 'TEMPORARY')).toBe(true);
    expect(lookups.some((chip) => chip.label === 'Non-electronic')).toBe(true);
    const nonElec = lookups.find((chip) => chip.label === 'Non-electronic')!;
    const matchedIds = snapshot.rules
      .filter((rule) => matchesLookupFilter(rule, nonElec))
      .map((rule) => rule.id);
    expect(matchedIds).toContain('ca2-temporary');
  });

  it('matches nationality and residence lookup filters accurately', () => {
    const snapshot = content.ruleSnapshots.find(
      (entry) => entry.id === 'canada-rules-2026-10-25-v1',
    )!;
    const usIds = snapshot.rules
      .filter((rule) => matchesLookupFilter(rule, nationalityLookup('US')))
      .map((rule) => rule.id);
    expect(usIds).toContain('ca-us-citizen');

    const prIds = snapshot.rules
      .filter((rule) =>
        matchesLookupFilter(
          rule,
          residenceLookup({ country: 'CA', status: 'PERMANENT_RESIDENT' }),
        ),
      )
      .map((rule) => rule.id);
    expect(prIds).toContain('ca-canadian-pr');
    expect(prIds).toContain('ca-prtd');
  });

  it('never leaks hidden documents into observable rule matching before they are revealed', () => {
    const session = createStageSession(content, '001-sfo');
    const view = getPassengerView(session, content);
    const snapshot = content.ruleSnapshots.find(
      (entry) => entry.id === 'illustrative-rules-v1',
    )!;
    const matches = buildRuleMatches(
      {
        passenger: view.passenger,
        itinerary: view.itinerary,
        documents: view.documents,
        historical: false,
        hasTestingRequirement: false,
      },
      snapshot.rules,
    );
    expect(matches.has('training-passport')).toBe(true);
    expect(matches.has('training-visa')).toBe(true);
    expect(matches.has('training-referral')).toBe(false);
  });

  it('surfaces at least one relevant rule from observable facts for every authored case', () => {
    for (const item of content.cases) {
      const snapshot = content.ruleSnapshots.find(
        (entry) => entry.id === item.ruleSnapshotId,
      )!;
      const countries = [
        ...new Set(item.itinerary.map((leg) => leg.destinationCountry)),
      ];
      const scoped = snapshot.rules.filter(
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
          historical: Boolean(snapshot.historical),
          hasTestingRequirement: Boolean(snapshot.testingRequirement),
        },
        scoped,
      );
      expect(
        item.ruleIds.some((id) => matches.has(id)),
        `${item.id} should surface at least one relevant rule from observable booking/document traits`,
      ).toBe(true);
    }
  });

  it('distinguishes narrator case notes from direct passenger speech', () => {
    expect(
      isNarratorClue(
        'The passenger is a US citizen visiting Vancouver for four days.',
      ),
    ).toBe(true);
    expect(
      isNarratorClue(
        'The Canadian permanent resident lost the PR card abroad. Ask to see the actual document.',
      ),
    ).toBe(true);
    expect(
      isNarratorClue(
        'The transfer voucher says a bus across Tokyo. My Singapore visa is ready.',
      ),
    ).toBe(false);
    expect(
      isNarratorClue(
        'My usual passport was replaced with this temporary booklet.',
      ),
    ).toBe(false);
  });
});
