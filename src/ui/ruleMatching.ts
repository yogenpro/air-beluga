import type {
  PassengerCase,
  RuleSnapshot,
  TravelDocument,
} from '../core/types';
import { countryName, countrySearchTerms } from './labels';

export type Rule = RuleSnapshot['rules'][number];

/**
 * Player-facing subset used strictly for observable-fact signposting.
 * Never accepts `case.ruleIds`, `resolution`, or unrevealed documents.
 */
export interface ObservableDeskContext {
  passenger: PassengerCase['passenger'];
  itinerary: PassengerCase['itinerary'];
  documents: TravelDocument[];
  historical: boolean;
  hasTestingRequirement: boolean;
}

export interface LookupFilter {
  id: string;
  label: string;
  terms: string[];
  country?: string;
}

function normalizedText(rule: Rule): string {
  return `${rule.title} ${rule.body}`.toLowerCase();
}

function containsTerm(haystack: string, term: string): boolean {
  const clean = term.trim().toLowerCase();
  if (!clean) return false;
  if (clean.length <= 3 && /^[a-z0-9]+$/.test(clean)) {
    return new RegExp(`\\b${clean}\\b`, 'i').test(haystack);
  }
  return haystack.includes(clean);
}

function matchesAny(haystack: string, terms: readonly string[]): boolean {
  return terms.some((term) => containsTerm(haystack, term));
}

export function matchesLookupFilter(rule: Rule, filter: LookupFilter): boolean {
  if (filter.country) {
    const ruleCountries = rule.jurisdictionCountry
      ? [rule.jurisdictionCountry]
      : [...rule.scope.destinationCountries, ...rule.scope.transitCountries];
    if (!ruleCountries.includes(filter.country)) return false;
  }
  if (filter.terms.length === 0) return true;
  return matchesAny(normalizedText(rule), filter.terms);
}

export function nationalityLookup(code: string): LookupFilter {
  const terms = [...countrySearchTerms(code)];
  if (code === 'US') {
    terms.push('us citizens');
  }
  return {
    id: `nat:${code}`,
    label: `${code} · ${countryName(code)}`,
    terms,
  };
}

export function residenceLookup(
  residence: NonNullable<PassengerCase['passenger']['residence']>,
): LookupFilter {
  if (residence.status === 'STUDENT') {
    return {
      id: `res:${residence.country}:student`,
      label: `${residence.country} · Student`,
      terms: [
        'study permit',
        'student',
        'returning after visiting only the us',
      ],
    };
  }
  if (residence.country === 'CA') {
    return {
      id: 'res:CA:pr',
      label: 'CA · Permanent resident',
      terms: [
        'canadian permanent resident',
        'pr card',
        'prtd',
        'permanent resident travel document',
        'returning without a pr card',
      ],
    };
  }
  if (residence.country === 'US') {
    return {
      id: 'res:US:pr',
      label: 'US · Permanent resident',
      terms: [
        'us permanent resident',
        'u.s. permanent resident',
        'us lawful permanent',
        'green card',
        'i-551',
        'i-327',
        'expired card',
      ],
    };
  }
  return {
    id: `res:${residence.country}:pr`,
    label: `${residence.country} · Permanent resident`,
    terms: ['permanent resident', 'residence permit', 'resident exception'],
  };
}

export function legLookup(
  leg: PassengerCase['itinerary'][number],
  index: number,
): LookupFilter {
  const destName = countryName(leg.destinationCountry);
  if (leg.transportMode === 'GROUND') {
    return {
      id: `leg:${index}:ground`,
      label: `Ground transfer · Enters ${destName}`,
      country: leg.destinationCountry,
      terms: [
        'airside',
        'transfer',
        'narita',
        'haneda',
        'saint-martin',
        'andorra',
        'gibraltar',
        'road',
        'border',
        'overseas',
        'entry',
        'transit',
        'immigration',
      ],
    };
  }
  if (leg.transit === 'LANDSIDE') {
    return {
      id: `leg:${index}:landside`,
      label: `Landside connection · ${destName}`,
      country: leg.destinationCountry,
      terms: [
        'landside',
        'airside',
        'transfer',
        'transit',
        'immigration',
        'entry',
        'stopover',
        're-entry',
        'schengen',
        '96-hour',
        'vftf',
        'registration',
      ],
    };
  }
  if (leg.transit === 'AIRSIDE') {
    return {
      id: `leg:${index}:airside`,
      label: `Airside transit · ${destName}`,
      country: leg.destinationCountry,
      terms: [
        'airside',
        'airbridge',
        'airhead',
        'transfer',
        'transit',
        'immigration clearance',
        'connecting',
        'onward',
      ],
    };
  }
  return {
    id: `leg:${index}:dest`,
    label: `Destination · ${destName}`,
    country: leg.destinationCountry,
    terms: [
      'entry',
      'visa',
      'visitor',
      'passport',
      'permit',
      'treaty',
      'registration',
      'arrival card',
      'evisa',
      'eta',
      'cofa',
      'schengen',
      'permanent resident',
    ],
  };
}

export function separateTicketLookup(
  leg: PassengerCase['itinerary'][number],
  index: number,
): LookupFilter {
  return {
    id: `leg:${index}:separate`,
    label: `Separate ticket · ${countryName(leg.destinationCountry)}`,
    country: leg.destinationCountry,
    terms: [
      'separate ticket',
      'baggage',
      'airside',
      'landside',
      'immigration clearance',
      'transfer',
      'transit',
    ],
  };
}

export function historicalTestingLookup(rulesDate: string): LookupFilter {
  return {
    id: `hist:${rulesDate}`,
    label: `Historical rules · ${rulesDate}`,
    terms: [
      '18-hour',
      'collection time',
      'rapid pcr',
      'laboratory',
      'testing',
      'utc',
    ],
  };
}

export function documentAttributeLookups(
  document: TravelDocument,
): LookupFilter[] {
  const lookups: LookupFilter[] = [];
  const a = document.attributes;
  if (a.documentCode) {
    if (a.documentCode === 'CARIBBEAN-VISA') {
      lookups.push({
        id: `doc:${document.id}:code:${a.documentCode}`,
        label: 'Caribbean visa',
        terms: ['caribbean visa', 'sint maarten', 'schengen'],
      });
    } else if (a.documentCode === 'UK-BIVS') {
      lookups.push({
        id: `doc:${document.id}:code:${a.documentCode}`,
        label: 'BIVS visa',
        terms: ['bivs', 'british-irish', 'ireland', 'common travel area'],
      });
    } else if (a.documentCode === 'EU-RP') {
      lookups.push({
        id: `doc:${document.id}:code:${a.documentCode}`,
        label: 'Schengen residence permit',
        terms: [
          'residence permit',
          'schengen',
          'greenland',
          'faroe',
          'overseas',
          'gibraltar',
          'cyprus',
          'datv',
        ],
      });
    } else if (
      ![
        'AC-EVISA',
        'AT-PERMIT',
        'G-CNMI-ETA',
        'EVS-TAP',
        'US-ESTA',
        'UK-ETA',
      ].includes(a.documentCode)
    ) {
      lookups.push({
        id: `doc:${document.id}:code:${a.documentCode}`,
        label: a.documentCode,
        terms: [
          a.documentCode.toLowerCase(),
          'travel document',
          'refugee',
          'permanent resident',
          'green card',
        ],
      });
    }
  }
  if (a.passportKind && a.passportKind !== 'ORDINARY') {
    const kind = a.passportKind.toLowerCase();
    lookups.push({
      id: `doc:${document.id}:kind:${kind}`,
      label: a.passportKind,
      terms: [kind, 'diplomatic', 'official', 'electronic', 'temporary'],
    });
  }
  if (a.biometric === false) {
    lookups.push({
      id: `doc:${document.id}:non-electronic`,
      label: 'Non-electronic',
      terms: ['electronic', 'non-electronic', 'biometric', 'icao'],
    });
  }
  if (document.type === 'STUDY_PERMIT') {
    lookups.push({
      id: `doc:${document.id}:study`,
      label: 'Study permit',
      terms: [
        'study permit',
        'student',
        'returning after visiting only the us',
      ],
    });
  }
  if (document.type === 'PERMANENT_RESIDENT_TRAVEL_DOCUMENT') {
    lookups.push({
      id: `doc:${document.id}:prtd`,
      label: 'PRTD',
      terms: ['prtd', 'without a pr card', 'canadian permanent resident'],
    });
  }
  if (document.type === 'ELECTRONIC_AUTHORIZATION') {
    const cat = `${a.category ?? ''} ${a.status ?? ''}`.toLowerCase();
    if (a.documentCode === 'AC-EVISA') {
      lookups.push({
        id: `doc:${document.id}:ac-evisa`,
        label: 'Ascension e-Visa',
        country: 'SH',
        terms: ['ascension', 'e-visa', 'airbridge'],
      });
    } else if (a.documentCode === 'AT-PERMIT') {
      lookups.push({
        id: `doc:${document.id}:at-permit`,
        label: 'Antarctic permit',
        country: 'AQ',
        terms: ['antarctic', 'treaty', 'operator permit'],
      });
    } else if (a.documentCode === 'G-CNMI-ETA') {
      lookups.push({
        id: `doc:${document.id}:g-cnmi`,
        label: 'G-CNMI eTA',
        terms: ['g-cnmi', 'guam', 'cnmi', 'hawaii', 'honolulu'],
      });
    } else if (a.documentCode === 'EVS-TAP') {
      lookups.push({
        id: `doc:${document.id}:evs-tap`,
        label: 'EVS-TAP notice',
        terms: ['evs-tap', 'suspended', 'saipan', 'cnmi'],
      });
    } else if (a.documentCode === 'US-ESTA') {
      lookups.push({
        id: `doc:${document.id}:esta`,
        label: 'ESTA record',
        country: 'US',
        terms: [
          'esta',
          'hawaii',
          'honolulu',
          'united states',
          'vwp',
          'e-passport',
        ],
      });
    } else if (a.documentCode === 'UK-ETA') {
      lookups.push({
        id: `doc:${document.id}:uk-eta`,
        label: 'UK ETA record',
        country: 'GB',
        terms: ['uk eta', 'electronic travel authorisation', 'dual', 'british'],
      });
    } else if (cat.includes('arrival card')) {
      lookups.push({
        id: `doc:${document.id}:arrival`,
        label: 'Arrival card',
        terms: ['arrival card', 'entry visa'],
      });
    } else if (cat.includes('evisa') || document.issuingCountry === 'JP') {
      lookups.push({
        id: `doc:${document.id}:evisa`,
        label: 'Japan eVISA',
        country: 'JP',
        terms: ['evisa', 'issuance notice', 'live'],
      });
    } else if (document.issuingCountry === 'HK') {
      lookups.push({
        id: `doc:${document.id}:par`,
        label: 'HK registration',
        country: 'HK',
        terms: ['registration', 'pre-arrival'],
      });
    } else {
      lookups.push({
        id: `doc:${document.id}:eta`,
        label: 'eTA record',
        terms: ['eta', 'electronic'],
      });
    }
  }
  if (document.type === 'COVID_TEST') {
    lookups.push({
      id: `doc:${document.id}:test`,
      label: 'Lab report rules',
      terms: ['collection', 'laboratory', 'rapid pcr', 'antigen', 'testing'],
    });
  }
  return lookups;
}

/**
 * Computes human-readable observable match tags for each scoped rule.
 * Strictly driven by player-visible booking and currently presented documents.
 */
export function buildRuleMatches(
  context: ObservableDeskContext,
  rules: readonly Rule[],
): Map<string, string[]> {
  const matches = new Map<string, string[]>();
  const add = (ruleId: string, tag: string) => {
    const existing = matches.get(ruleId) ?? [];
    if (!existing.includes(tag)) {
      existing.push(tag);
      matches.set(ruleId, existing);
    }
  };

  const nat = context.passenger.nationality;
  const additionalNats = context.passenger.additionalNationalities ?? [];
  const natTerms = countrySearchTerms(nat);
  const res = context.passenger.residence;
  const hasAirside = context.itinerary.some((leg) => leg.transit === 'AIRSIDE');
  const hasLandside = context.itinerary.some(
    (leg) => leg.transit === 'LANDSIDE',
  );
  const hasGround = context.itinerary.some(
    (leg) => leg.transportMode === 'GROUND',
  );
  const hasConnection = context.itinerary.length > 1;
  const hasSeparateTicket = context.itinerary.some((leg) => leg.separateTicket);
  const transitCountries = new Set(
    context.itinerary.slice(0, -1).map((leg) => leg.destinationCountry),
  );
  const finalCountry = context.itinerary.at(-1)?.destinationCountry;

  for (const rule of rules) {
    const text = normalizedText(rule);

    // 1. Nationality direct mention
    if (matchesAny(text, natTerms)) {
      // Avoid matching a nationality solely from an unrelated example or
      // third-party issuer list on rules targeting a different category.
      const isUnrelatedUsMention =
        nat === 'US' &&
        ((text.includes('visiting only the us') &&
          !text.includes('us citizen')) ||
          (text.includes('for the indian transit cases') &&
            !text.includes('us citizen')));
      const isUnrelatedStudentExample =
        nat === 'IN' &&
        rule.title.toLowerCase().includes('study permit') &&
        res?.status !== 'STUDENT' &&
        !context.documents.some((doc) => doc.type === 'STUDY_PERMIT');
      if (!isUnrelatedUsMention && !isUnrelatedStudentExample) {
        add(rule.id, nat);
      }
    }

    // 1a. Additional nationalities (dual citizenship)
    for (const extraNat of additionalNats) {
      if (
        matchesAny(text, countrySearchTerms(extraNat)) ||
        matchesAny(text, ['dual citizen', 'dual national', 'own passport'])
      ) {
        add(rule.id, `Dual ${extraNat}`);
      }
    }

    // 1b. Final destination baseline entry rule on multi-jurisdiction routes
    if (
      finalCountry &&
      (rule.jurisdictionCountry === finalCountry ||
        (!rule.jurisdictionCountry &&
          rule.scope.destinationCountries.includes(finalCountry))) &&
      matchesAny(text, [
        'entry visa, arrival card and passport',
        'entry visa, eta or canadian passport',
        'entry and passport-specific exemptions',
        'visitor stays versus work permits',
        'treaty operator permits',
        'antarctic treaty',
        'visa-free treaty zone',
        'schengen re-entry after svalbard',
        'separate territorial remark',
        'territorial g-cnmi eta limits',
        'suspended evs-tap',
        'cofa exemption versus territorial waivers',
        'extra-schengen visa exemptions',
        'outside schengen',
        'caribbean visas do not grant entry',
        'british-irish visa scheme',
        'common travel area limits',
        'schengen alignment',
        'non-schengen eu equivalency',
        'exiting schengen requires',
        '10-year issue-date',
        'valid visa in an expired passport',
        'uk eta passport link',
        'vwp/esta requires',
        'no sterile airside transit',
        '240-hour visa-free transit',
      ])
    ) {
      add(rule.id, `${finalCountry} entry`);
    }

    // 2. Residence status
    if (res) {
      if (
        res.status === 'STUDENT' &&
        matchesAny(text, ['study permit', 'student', 'visiting only the us'])
      ) {
        add(rule.id, `${res.country} student`);
      } else if (
        res.status === 'PERMANENT_RESIDENT' &&
        res.country === 'CA' &&
        matchesAny(text, ['canadian permanent resident', 'pr card', 'prtd'])
      ) {
        add(rule.id, 'CA PR');
      } else if (
        res.status === 'PERMANENT_RESIDENT' &&
        res.country === 'US' &&
        matchesAny(text, [
          'us permanent resident',
          'u.s. permanent resident',
          'green card',
          'i-551',
          'expired card',
        ])
      ) {
        add(rule.id, 'US PR');
      } else if (
        res.status === 'PERMANENT_RESIDENT' &&
        matchesAny(text, ['residence permit', 'schengen residence'])
      ) {
        add(rule.id, `${res.country} PR`);
      }
    }

    // 3. Transit / ground / connection mechanics
    if (
      hasGround &&
      (!rule.jurisdictionCountry ||
        transitCountries.has(rule.jurisdictionCountry)) &&
      matchesAny(text, [
        'narita',
        'haneda',
        'airside',
        'transfer',
        'saint-martin',
        'andorra',
        'gibraltar',
        'road',
        'open border',
        'land border',
      ])
    ) {
      add(rule.id, 'Ground transfer');
    } else if (
      hasLandside &&
      (!rule.jurisdictionCountry ||
        transitCountries.has(rule.jurisdictionCountry)) &&
      matchesAny(text, [
        'landside',
        'airside',
        'transfer',
        'transit',
        'immigration',
        'stopover',
        're-entry',
        '96-hour',
        'vftf',
      ])
    ) {
      add(rule.id, 'Landside');
    } else if (
      hasAirside &&
      (!rule.jurisdictionCountry ||
        transitCountries.has(rule.jurisdictionCountry)) &&
      matchesAny(text, [
        'airside',
        'airbridge',
        'airhead',
        'transfer',
        'immigration clearance',
      ])
    ) {
      add(rule.id, 'Airside');
    }
    if (
      hasSeparateTicket &&
      matchesAny(text, ['separate ticket', 'immigration clearance', 'baggage'])
    ) {
      add(rule.id, 'Separate ticket');
    }
    if (hasConnection && matchesAny(text, ['connecting journey', 'onward'])) {
      add(rule.id, 'Connection');
    }

    // 4. Presented document traits
    for (const doc of context.documents) {
      const a = doc.attributes;
      if (doc.type === 'PASSPORT') {
        if (
          a.passportKind &&
          a.passportKind !== 'ORDINARY' &&
          matchesAny(text, [
            a.passportKind.toLowerCase(),
            'diplomatic',
            'official',
            'electronic',
          ])
        ) {
          add(rule.id, a.passportKind.toLowerCase());
        }
        if (
          a.biometric === false &&
          matchesAny(text, ['electronic', 'non-electronic', 'biometric'])
        ) {
          add(rule.id, 'Non-electronic');
        }
        if (matchesAny(text, ['training passport validity'])) {
          add(rule.id, 'Passport');
        }
      }
      if (
        doc.type === 'TRAVEL_DOCUMENT' &&
        matchesAny(text, [
          'travel document',
          'refugee',
          'i-571',
          'i-327',
          a.documentCode?.toLowerCase() ?? '',
        ])
      ) {
        add(rule.id, a.documentCode ?? 'Travel doc');
      }
      if (
        doc.type === 'RESIDENCE_PERMIT' &&
        matchesAny(text, [
          'resident',
          'green card',
          'i-551',
          'pr card',
          'expired card',
          'manual-review',
          'supervisor referral',
          'qualifying',
        ])
      ) {
        add(rule.id, a.documentCode ?? 'Residence card');
      }
      if (
        doc.type === 'STUDY_PERMIT' &&
        matchesAny(text, ['study permit', 'visiting only the us'])
      ) {
        add(rule.id, 'Study permit');
      }
      if (
        doc.type === 'PERMANENT_RESIDENT_TRAVEL_DOCUMENT' &&
        matchesAny(text, ['prtd', 'without a pr card', 'canadian permanent'])
      ) {
        add(rule.id, 'PRTD');
      }
      if (doc.type === 'VISA') {
        const titleLower = rule.title.toLowerCase();
        if (
          doc.issuingCountry === 'US' &&
          matchesAny(text, ['u.s. visa', 'us visa'])
        ) {
          add(rule.id, 'U.S. visa');
        } else if (
          a.documentCode === 'CARIBBEAN-VISA' &&
          matchesAny(text, ['caribbean visa'])
        ) {
          add(rule.id, 'Caribbean visa');
        } else if (
          a.documentCode === 'UK-BIVS' &&
          matchesAny(text, ['bivs', 'british-irish'])
        ) {
          add(rule.id, 'BIVS visa');
        } else if (
          doc.issuingCountry === 'GB' &&
          matchesAny(text, ['uk visitor visa', 'uk visa', 'bivs', 'gibraltar'])
        ) {
          add(rule.id, 'UK visa');
        } else if (
          ['NO', 'DK', 'FR'].includes(doc.issuingCountry) &&
          matchesAny(text, [
            'schengen visa',
            'territorial remark',
            'cyprus',
            'andorra',
            'gibraltar',
          ])
        ) {
          add(rule.id, 'Schengen visa');
        } else if (
          doc.issuingCountry === 'CL' &&
          matchesAny(text, ['chile', 'punta arenas'])
        ) {
          add(rule.id, 'CL visa');
        } else if (
          doc.issuingCountry === finalCountry &&
          matchesAny(titleLower, [
            'visitor permission',
            'entry visa',
            'visitor passports',
          ])
        ) {
          add(rule.id, `${doc.issuingCountry} visa`);
        }
      }
      if (doc.type === 'ELECTRONIC_AUTHORIZATION') {
        const desc = `${a.category ?? ''} ${a.status ?? ''}`.toLowerCase();
        if (
          a.documentCode === 'AC-EVISA' &&
          matchesAny(text, ['ascension', 'e-visa'])
        ) {
          add(rule.id, 'Ascension e-Visa');
        } else if (
          a.documentCode === 'AT-PERMIT' &&
          matchesAny(text, ['antarctic', 'operator permit'])
        ) {
          add(rule.id, 'Antarctic permit');
        } else if (
          a.documentCode === 'G-CNMI-ETA' &&
          matchesAny(text, ['g-cnmi', 'guam', 'cnmi'])
        ) {
          add(rule.id, 'G-CNMI eTA');
        } else if (
          a.documentCode === 'EVS-TAP' &&
          matchesAny(text, ['evs-tap', 'suspended'])
        ) {
          add(rule.id, 'EVS-TAP');
        } else if (a.documentCode === 'US-ESTA' && matchesAny(text, ['esta'])) {
          add(rule.id, 'ESTA');
        } else if (
          a.documentCode === 'UK-ETA' &&
          matchesAny(text, ['uk eta', 'electronic travel authorisation'])
        ) {
          add(rule.id, 'UK ETA');
        } else if (
          desc.includes('evisa') &&
          matchesAny(text, ['evisa', 'issuance notice'])
        ) {
          add(rule.id, 'eVISA');
        } else if (
          desc.includes('arrival card') &&
          matchesAny(text, ['arrival card'])
        ) {
          add(rule.id, 'Arrival card');
        } else if (
          doc.issuingCountry === 'HK' &&
          matchesAny(text, ['registration', 'pre-arrival'])
        ) {
          add(rule.id, 'HK registration');
        } else if (doc.issuingCountry === 'CA' && matchesAny(text, ['eta'])) {
          add(rule.id, 'eTA');
        }
      }
      if (
        doc.type === 'COVID_TEST' &&
        matchesAny(text, ['testing', 'collection', 'laboratory', 'rapid pcr'])
      ) {
        add(rule.id, 'Test report');
      }
      if (
        doc.type === 'ONWARD_TICKET' &&
        matchesAny(text, ['onward', '96-hour', 'connecting'])
      ) {
        add(rule.id, 'Onward ticket');
      }
    }

    // 5. Historical testing baseline
    if (
      context.hasTestingRequirement &&
      matchesAny(text, ['testing requirement', '18-hour'])
    ) {
      add(rule.id, 'Route test');
    }
  }

  return matches;
}
