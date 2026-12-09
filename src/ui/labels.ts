import type { Decision, TravelDocument } from '../core/types';

export const DECISION_LABELS: Record<Decision, string> = {
  CHECK_IN: 'Check in',
  DENY: 'Deny',
  ESCALATE: 'Escalate',
};

export const DECISION_GUIDES: Record<Decision, string> = {
  CHECK_IN: 'Identity, transit & entry rules proven',
  DENY: 'Confirmed rule failure; no valid alternative',
  ESCALATE: 'Unresolved conflict or gap after checks',
};

export const DOCUMENT_LABELS: Record<TravelDocument['type'], string> = {
  PASSPORT: 'passport',
  TRAVEL_DOCUMENT: 'travel document',
  COVID_TEST: 'COVID test report',
  VISA: 'visa',
  RESIDENCE_PERMIT: 'residence permit',
  ONWARD_TICKET: 'onward ticket',
  ELECTRONIC_AUTHORIZATION: 'eTA status record',
  STUDY_PERMIT: 'study permit',
  PERMANENT_RESIDENT_TRAVEL_DOCUMENT: 'permanent resident travel document',
};

export const SHORT_DOCUMENT_LABELS: Record<TravelDocument['type'], string> = {
  PASSPORT: 'Passport',
  TRAVEL_DOCUMENT: 'Travel doc',
  COVID_TEST: 'Test report',
  VISA: 'Visa',
  RESIDENCE_PERMIT: 'Residence permit',
  ONWARD_TICKET: 'Onward ticket',
  ELECTRONIC_AUTHORIZATION: 'Electronic record',
  STUDY_PERMIT: 'Study permit',
  PERMANENT_RESIDENT_TRAVEL_DOCUMENT: 'PRTD',
};

export const COUNTRY_NAMES: Record<string, string> = {
  CA: 'Canada',
  CN: 'China',
  FR: 'France',
  GB: 'United Kingdom',
  HK: 'Hong Kong SAR',
  ID: 'Indonesia',
  IE: 'Ireland',
  IN: 'India',
  JP: 'Japan',
  RO: 'Romania',
  SG: 'Singapore',
  SY: 'Syria',
  TH: 'Thailand',
  US: 'United States',
  XY: 'State XY',
  XZ: 'State XZ',
};

export const COUNTRY_SEARCH_TERMS: Record<string, readonly string[]> = {
  CA: ['canada', 'canadian'],
  CN: ['china', 'chinese'],
  FR: ['france', 'french'],
  GB: ['united kingdom', 'british', 'uk'],
  HK: ['hong kong'],
  ID: ['indonesia', 'indonesian'],
  IE: ['ireland', 'irish'],
  IN: ['india', 'indian'],
  JP: ['japan', 'japanese'],
  RO: ['romania', 'romanian'],
  SG: ['singapore', 'singaporean'],
  SY: ['syria', 'syrian'],
  TH: ['thailand', 'thai'],
  US: ['united states', 'u.s.', 'us citizen', 'us permanent', 'us lawful'],
  XY: ['xy'],
  XZ: ['xz'],
};

export const AIRPORT_NAMES: Record<string, string> = {
  DEL: 'Delhi',
  DUB: 'Dublin',
  HKG: 'Hong Kong',
  HND: 'Tokyo Haneda',
  LAX: 'Los Angeles',
  LHR: 'London Heathrow',
  NRT: 'Tokyo Narita',
  SFO: 'San Francisco',
  SIN: 'Singapore',
  YVR: 'Vancouver',
};

export function countryName(code: string): string {
  return COUNTRY_NAMES[code] ?? code;
}

export function countrySearchTerms(code: string): readonly string[] {
  return COUNTRY_SEARCH_TERMS[code] ?? [code.toLowerCase()];
}

export function airportCity(code: string): string {
  return AIRPORT_NAMES[code] ?? code;
}

/**
 * Older Canadian and illustrative cases write some clues as third-person desk
 * briefs instead of direct passenger dialogue. Detect those without mutating
 * frozen case text so quotes only wrap spoken lines.
 */
export function isNarratorClue(clue: string): boolean {
  const trimmed = clue.trim();
  return (
    /^The\s+(?:passenger|traveller|traveler|student|returning|Canadian|Indian|visitor|British|French|Chinese|US|U\.S\.)\b/i.test(
      trimmed,
    ) || /\b(?:Ask to|Resolve whether|Clarify the)\b/.test(trimmed)
  );
}
