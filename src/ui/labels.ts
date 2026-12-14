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
  AD: 'Andorra',
  AQ: 'Antarctica',
  BQ: 'Caribbean Netherlands (Saba)',
  CA: 'Canada',
  CL: 'Chile',
  CN: 'China',
  CY: 'Cyprus',
  DK: 'Denmark',
  ES: 'Spain',
  FK: 'Falkland Islands',
  FM: 'Micronesia',
  FO: 'Faroe Islands',
  FR: 'France',
  GB: 'United Kingdom',
  GI: 'Gibraltar',
  GL: 'Greenland',
  GU: 'Guam',
  HK: 'Hong Kong SAR',
  ID: 'Indonesia',
  IE: 'Ireland',
  IN: 'India',
  IS: 'Iceland',
  JP: 'Japan',
  MF: 'Saint-Martin (French)',
  MH: 'Marshall Islands',
  MP: 'Northern Mariana Islands',
  NL: 'Netherlands',
  NO: 'Norway',
  PW: 'Palau',
  RO: 'Romania',
  SG: 'Singapore',
  SH: 'Saint Helena & Ascension',
  SJ: 'Svalbard',
  SX: 'Sint Maarten (Dutch)',
  SY: 'Syria',
  TH: 'Thailand',
  US: 'United States',
  XY: 'State XY',
  XZ: 'State XZ',
};

export const COUNTRY_SEARCH_TERMS: Record<string, readonly string[]> = {
  AD: ['andorra', 'andorran', 'pyrenees'],
  AQ: ['antarctica', 'antarctic', 'treaty', 'king george'],
  BQ: ['saba', 'caribbean netherlands', 'dutch caribbean'],
  CA: ['canada', 'canadian'],
  CL: ['chile', 'chilean', 'punta arenas'],
  CN: ['china', 'chinese', 'prc', 'shanghai'],
  CY: ['cyprus', 'cypriot', 'larnaca'],
  DK: ['denmark', 'danish', 'copenhagen', 'schengen'],
  ES: ['spain', 'spanish', 'barcelona', 'malaga', 'schengen'],
  FK: ['falkland', 'falklands', 'mount pleasant'],
  FM: ['micronesia', 'micronesian', 'cofa', 'compact'],
  FO: ['faroe', 'faroese'],
  FR: ['france', 'french', 'schengen'],
  GB: ['united kingdom', 'british', 'uk'],
  GI: ['gibraltar', 'gibraltarian'],
  GL: ['greenland', 'nuuk'],
  GU: ['guam', 'g-cnmi'],
  HK: ['hong kong'],
  ID: ['indonesia', 'indonesian'],
  IE: ['ireland', 'irish', 'dublin', 'bivs', 'common travel area'],
  IN: ['india', 'indian'],
  IS: ['iceland', 'icelandic'],
  JP: ['japan', 'japanese'],
  MF: [
    'saint-martin',
    'overseas france',
    'french overseas',
    'ctom',
    'collectivity',
  ],
  MH: ['marshall islands', 'marshallese', 'cofa', 'compact'],
  MP: ['northern mariana', 'saipan', 'cnmi', 'evs-tap'],
  NL: ['netherlands', 'dutch', 'caribbean visa', 'amsterdam', 'schengen'],
  NO: ['norway', 'norwegian', 'schengen'],
  PW: ['palau', 'palauan', 'cofa', 'compact'],
  RO: ['romania', 'romanian'],
  SG: ['singapore', 'singaporean'],
  SH: ['ascension', 'saint helena', 'airbridge'],
  SJ: ['svalbard', 'longyearbyen'],
  SX: ['sint maarten', 'dutch caribbean'],
  SY: ['syria', 'syrian'],
  TH: ['thailand', 'thai'],
  US: [
    'united states',
    'u.s.',
    'us citizen',
    'us permanent',
    'us lawful',
    'hawaii',
    'honolulu',
  ],
  XY: ['xy'],
  XZ: ['xz'],
};

export const AIRPORT_NAMES: Record<string, string> = {
  AGP: 'Málaga',
  ALV: 'Andorra la Vella',
  AMS: 'Amsterdam Schiphol',
  ASI: 'Ascension Island',
  BCN: 'Barcelona',
  CDG: 'Paris Charles de Gaulle',
  CPH: 'Copenhagen',
  DEL: 'Delhi',
  DUB: 'Dublin',
  FAE: 'Vágar (Faroe Islands)',
  GIB: 'Gibraltar',
  GOH: 'Nuuk (Greenland)',
  GUM: 'Guam',
  HKG: 'Hong Kong',
  HLE: 'Saint Helena',
  HND: 'Tokyo Haneda',
  HNL: 'Honolulu',
  JFK: 'New York JFK',
  KEF: 'Keflavík (Iceland)',
  LAX: 'Los Angeles',
  LCA: 'Larnaca (Cyprus)',
  LGW: 'London Gatwick',
  LHR: 'London Heathrow',
  LYR: 'Longyearbyen (Svalbard)',
  MAJ: 'Majuro (Marshall Islands)',
  MPN: 'Mount Pleasant (Falklands)',
  NRT: 'Tokyo Narita',
  ORD: 'Chicago O’Hare',
  ORY: 'Paris Orly',
  OSL: 'Oslo',
  PUQ: 'Punta Arenas',
  PVG: 'Shanghai Pudong',
  ROR: 'Koror (Palau)',
  SAB: 'Saba',
  SFG: 'Grand Case (French Saint-Martin)',
  SFO: 'San Francisco',
  SIN: 'Singapore',
  SPN: 'Saipan (CNMI)',
  SXM: 'Sint Maarten (Dutch)',
  TLS: 'Toulouse',
  TNM: 'King George Island (Antarctica)',
  YVR: 'Vancouver',
  YYZ: 'Toronto Pearson',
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
