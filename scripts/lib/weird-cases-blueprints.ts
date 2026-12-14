import type {
  DailyPool,
  PassengerCase,
  RuleSnapshot,
  Stage,
  TravelDocument,
} from '../../src/core/types';
import {
  airLeg,
  auditCoverageMatrix,
  buildVerifiedCase,
  electronicAuthDoc,
  groundLeg,
  makeSurnameTypo,
  onwardTicketDoc,
  passportDoc,
  PassengerIdentityRegistry,
  residencePermitDoc,
  syntheticNumber,
  visaDoc,
  type CoverageCell,
  type GeneratedPack,
  type ParametricCaseInput,
} from './case-generator';

export const WEIRD_CASES_DATE = '2026-12-14';
export const WEIRD_CASES_SNAPSHOT_ID = 'weird-cases-2026-12-14-v1';
export const WEIRD_CASES_RELEASE_VERSION = 'weird-cases-2026-12-14-v6';
export const WEIRD_CASES_DAILY_BOUNDARY = '2026-12-20';

const SRC = {
  usCbpEsta: {
    url: 'https://www.cbp.gov/travel/international-visitors/esta',
    publisher: 'U.S. Customs and Border Protection',
    verifiedDate: WEIRD_CASES_DATE,
  },
  usCbpVwp: {
    url: 'https://www.cbp.gov/travel/international-visitors/visa-waiver-program',
    publisher: 'U.S. Customs and Border Protection',
    verifiedDate: WEIRD_CASES_DATE,
  },
  usCbpCitizens: {
    url: 'https://www.cbp.gov/travel/us-citizens',
    publisher: 'U.S. Customs and Border Protection',
    verifiedDate: WEIRD_CASES_DATE,
  },
  usDhsTravel: {
    url: 'https://www.dhs.gov/travel-document-requirements',
    publisher: 'U.S. Department of Homeland Security',
    verifiedDate: WEIRD_CASES_DATE,
  },
  usUsaVisas: {
    url: 'https://www.usa.gov/non-immigrant-visas',
    publisher: 'USA.gov',
    verifiedDate: WEIRD_CASES_DATE,
  },
  ukDatv: {
    url: 'https://www.gov.uk/transit-visa/direct-airside-transit-visa',
    publisher: 'UK Home Office (GOV.UK)',
    verifiedDate: WEIRD_CASES_DATE,
  },
  ukVisitorTransit: {
    url: 'https://www.gov.uk/transit-visa/visitor-in-transit-visa',
    publisher: 'UK Home Office (GOV.UK)',
    verifiedDate: WEIRD_CASES_DATE,
  },
  ukEta: {
    url: 'https://www.gov.uk/eta',
    publisher: 'UK Home Office (GOV.UK)',
    verifiedDate: WEIRD_CASES_DATE,
  },
  ukDual: {
    url: 'https://www.gov.uk/dual-citizenship',
    publisher: 'UK Government (GOV.UK)',
    verifiedDate: WEIRD_CASES_DATE,
  },
  ukBivs: {
    url: 'https://www.gov.uk/government/publications/british-irish-visa-scheme/british-irish-visa-scheme',
    publisher: 'UK Home Office (GOV.UK)',
    verifiedDate: WEIRD_CASES_DATE,
  },
  ukGibraltar: {
    url: 'https://www.gov.uk/foreign-travel-advice/gibraltar/entry-requirements',
    publisher: 'UK FCDO (GOV.UK)',
    verifiedDate: WEIRD_CASES_DATE,
  },
  gibraltarGov: {
    url: 'https://www.gibraltar.gov.gi/',
    publisher: 'HM Government of Gibraltar',
    verifiedDate: WEIRD_CASES_DATE,
  },
  ukCyprus: {
    url: 'https://www.gov.uk/foreign-travel-advice/cyprus/entry-requirements',
    publisher: 'UK FCDO (GOV.UK)',
    verifiedDate: WEIRD_CASES_DATE,
  },
  ukAndorra: {
    url: 'https://www.gov.uk/foreign-travel-advice/andorra/entry-requirements',
    publisher: 'UK FCDO (GOV.UK)',
    verifiedDate: WEIRD_CASES_DATE,
  },
  ukIreland: {
    url: 'https://www.gov.uk/foreign-travel-advice/ireland/entry-requirements',
    publisher: 'UK FCDO (GOV.UK)',
    verifiedDate: WEIRD_CASES_DATE,
  },
  chinaNia: {
    url: 'https://en.nia.gov.cn/',
    publisher: 'National Immigration Administration of China (NIA)',
    verifiedDate: WEIRD_CASES_DATE,
  },
  ukChinaAdvice: {
    url: 'https://www.gov.uk/foreign-travel-advice/china/entry-requirements',
    publisher: 'UK FCDO (GOV.UK)',
    verifiedDate: WEIRD_CASES_DATE,
  },
  euSchengen: {
    url: 'https://europa.eu/youreurope/citizens/travel/entry-exit/non-eu-nationals/index_en.htm',
    publisher: 'European Union (Your Europe)',
    verifiedDate: WEIRD_CASES_DATE,
  },
  franceDiplomatie: {
    url: 'https://www.diplomatie.gouv.fr/en/services-to-foreigners/visiting-france',
    publisher: 'French Ministry for Europe and Foreign Affairs',
    verifiedDate: WEIRD_CASES_DATE,
  },
  ukUsaAdvice: {
    url: 'https://www.gov.uk/foreign-travel-advice/usa/entry-requirements',
    publisher: 'UK FCDO (GOV.UK)',
    verifiedDate: WEIRD_CASES_DATE,
  },
} as const;

export function buildWeirdCasesRuleSnapshot(): RuleSnapshot {
  return {
    id: WEIRD_CASES_SNAPSHOT_ID,
    asOfDate: WEIRD_CASES_DATE,
    reviewedDate: WEIRD_CASES_DATE,
    verificationStatus: 'VERIFIED',
    notice:
      'Source-reviewed on 2026-12-14 against primary government publications for asymmetric transit zones, passport/dual-citizenship traps, and European split borders. Air Beluga, passengers, document numbers and carrier escalation holds are fictional; no independent human or legal review is claimed.',
    rules: [
      {
        id: 'wc-us-no-airside',
        title: 'United States: no sterile airside transit (CBP entry required)',
        jurisdictionCountry: 'US',
        body: 'The United States has no sterile international airside transit. Every passenger changing flights at a U.S. airport (such as LAX or SFO) must clear CBP entry with a valid U.S. visa (C-1 or B1/B2), an approved ESTA linked to a valid Visa Waiver Program e-Passport (e.g. FR, GB, JP, CL), or Canadian citizenship on a valid Canadian passport. A Canadian visa or eTA never substitutes for U.S. transit permission.',
        scope: {
          departureAirports: ['SIN'],
          destinationCountries: ['CA', 'US'],
          transitCountries: ['US', 'GB'],
        },
        sources: [SRC.usCbpEsta, SRC.usDhsTravel, SRC.usUsaVisas],
      },
      {
        id: 'wc-uk-datv',
        title:
          'United Kingdom: Direct Airside Transit Visa (DATV) and exemptions',
        jurisdictionCountry: 'GB',
        body: 'Indian (IN) and Chinese (CN) citizens normally require a UK Direct Airside Transit Visa (DATV) even when remaining airside at LHR. They are exempt from a DATV when holding a valid visa for Canada, the U.S., Australia, or New Zealand (or an expired visa last used to enter that country less than 6 months ago), a valid U.S. I-551 or Canadian PR card, or a valid EEA/EU common-format residence permit (EU-RP). A Schengen Category C visitor visa or an exhausted single-entry visa does NOT exempt a DATV.',
        scope: {
          departureAirports: ['SIN'],
          destinationCountries: ['CA', 'FR', 'US'],
          transitCountries: ['GB'],
        },
        sources: [SRC.ukDatv, SRC.ukVisitorTransit],
      },
      {
        id: 'wc-uk-twov-landside',
        title:
          'United Kingdom: landside transit without visa (separate ticket / next-day limit)',
        jurisdictionCountry: 'GB',
        body: 'Passing UK border control landside on a separate ticket at LHR requires a Visitor in Transit visa unless every Transit Without Visa (TWOV) condition is met—including departing by air before 23:59 on the day after arrival with confirmed onward travel and a qualifying exemption document. A multi-day landside stopover departing past 23:59 the next day fails TWOV.',
        scope: {
          departureAirports: ['SIN'],
          destinationCountries: ['CA', 'FR', 'US'],
          transitCountries: ['GB'],
        },
        sources: [SRC.ukVisitorTransit, SRC.ukDatv],
      },
      {
        id: 'wc-cn-twov-240',
        title:
          'China: 240-hour visa-free transit (third country/region & eligible list)',
        jurisdictionCountry: 'CN',
        body: 'Ordinary passport holders from China’s 57 eligible 240-hour visa-free transit countries—including U.S. (US) and Indonesian (ID) citizens, who are NOT covered by China’s 30-day unilateral visa-free scheme—may transit mainland China (such as PVG) for up to 240 hours with a pre-booked confirmed onward ticket to a THIRD country or region (Hong Kong SAR counts as a third region). Returning to the origin country (SIN → PVG → SIN) fails the third-country rule, and excluded nationalities such as India (IN) cannot use 240-hour landside transit.',
        scope: {
          departureAirports: ['SIN'],
          destinationCountries: ['HK', 'JP', 'SG'],
          transitCountries: ['CN'],
        },
        sources: [SRC.chinaNia, SRC.ukChinaAdvice],
      },
      {
        id: 'wc-ca-entry-transit',
        title:
          'Canada: entry visa, eTA or Canadian passport for onward arrival',
        jurisdictionCountry: 'CA',
        body: 'Passengers bound for Canada (YYZ or YVR) must also hold valid Canadian entry permission: a Canadian passport, a valid approved eTA linked to their visa-exempt passport (GB, FR, JP), or a valid Canadian visitor visa with unused entries (IN, CN, ID). An exhausted single-entry visa (0 entries remaining) cannot board.',
        scope: {
          departureAirports: ['SIN'],
          destinationCountries: ['CA'],
          transitCountries: ['US', 'GB'],
        },
        sources: [SRC.usDhsTravel, SRC.ukDatv],
      },
      {
        id: 'wc-us-dual-citizen',
        title:
          'United States: dual U.S. citizens must enter on a U.S. passport',
        jurisdictionCountry: 'US',
        body: 'Under INA §215(b), all U.S. citizens—including dual nationals such as US+CA or US+GB—must enter the United States bearing a valid U.S. passport. Dual U.S. citizens are ineligible for ESTA and may not board a U.S.-bound flight using only a Canadian or other foreign passport.',
        scope: {
          departureAirports: ['YYZ'],
          destinationCountries: ['US'],
          transitCountries: [],
        },
        sources: [SRC.usCbpCitizens, SRC.usDhsTravel],
      },
      {
        id: 'wc-uk-eta-dual',
        title:
          'United Kingdom: UK ETA passport link and dual British citizen rule',
        jurisdictionCountry: 'GB',
        body: 'Visa-exempt visitors to the UK (such as CA, US, JP) require an approved UK Electronic Travel Authorisation (UK ETA) linked electronically to the exact passport presented at check-in—an ETA linked to a replaced passport does not transfer. Dual British citizens (e.g. GB+CA) cannot obtain or travel on a UK ETA and must present a valid British passport (or Irish passport / Certificate of Entitlement).',
        scope: {
          departureAirports: ['YYZ'],
          destinationCountries: ['GB'],
          transitCountries: [],
        },
        sources: [SRC.ukEta, SRC.ukDual],
      },
      {
        id: 'wc-us-vwp-epassport',
        title:
          'United States: VWP/ESTA requires a linked biometric e-Passport (emergency passports excluded)',
        jurisdictionCountry: 'US',
        body: 'Traveling to the United States under the Visa Waiver Program (ESTA) strictly requires a biometric e-Passport with an embedded chip and an approved ESTA tied to that exact passport number. A non-biometric emergency or temporary passport cannot use ESTA—even if an older ESTA exists—though an emergency passport carrying a valid U.S. consular visa is acceptable.',
        scope: {
          departureAirports: ['YYZ'],
          destinationCountries: ['US'],
          transitCountries: [],
        },
        sources: [SRC.usCbpVwp, SRC.usCbpEsta, SRC.ukUsaAdvice],
      },
      {
        id: 'wc-us-viopp',
        title:
          'United States: valid visa in an expired passport (VIOPP conditions)',
        jurisdictionCountry: 'US',
        body: 'A valid, unexpired, undamaged U.S. visa inside an expired passport remains valid when presented alongside a new valid passport of the same nationality and passport type (VIOPP). Removing, peeling, or detaching the visa sticker from the expired passport invalidates it immediately. Any legal name discrepancy between the expired passport and new passport requires verified name-change documentation.',
        scope: {
          departureAirports: ['YYZ'],
          destinationCountries: ['US'],
          transitCountries: [],
        },
        sources: [SRC.usUsaVisas, SRC.usDhsTravel],
      },
      {
        id: 'wc-schengen-ten-year',
        title:
          'Schengen Area: 10-year issue-date clock and 3-month post-departure validity',
        body: 'Non-EU/EEA visitor passports entering the Schengen Area (FR, NL, DK) must satisfy TWO independent clocks: (1) issued less than 10 years before the entry date (pre-2018 carryover validity beyond 10 years does not extend the issue clock), AND (2) valid for at least 3 months after the planned departure date from Schengen.',
        scope: {
          departureAirports: ['YYZ'],
          destinationCountries: ['FR', 'NL', 'DK'],
          transitCountries: [],
        },
        sources: [SRC.euSchengen, SRC.franceDiplomatie],
      },
      {
        id: 'wc-ie-cta-bivs',
        title:
          'Ireland: Common Travel Area limits & British-Irish Visa Scheme (BIVS)',
        jurisdictionCountry: 'IE',
        body: 'Ireland is outside the Schengen Area and separate from UK visa control. A standard UK visitor visa or Schengen visa does NOT authorize travel to Dublin (DUB). Under the British-Irish Visa Scheme (BIVS), only Indian (IN) and Chinese (CN) nationals holding a UK short-stay visa explicitly endorsed "BIVS" may travel onward to Ireland—and only after making their first entry into the UK.',
        scope: {
          departureAirports: ['LGW'],
          destinationCountries: ['IE'],
          transitCountries: [],
        },
        sources: [SRC.ukBivs, SRC.ukIreland],
      },
      {
        id: 'wc-gi-schengen-2026',
        title:
          'Gibraltar: July 2026 Schengen alignment (UK visas no longer exempt)',
        jurisdictionCountry: 'GI',
        body: 'Effective 15 July 2026 under the UK–EU Gibraltar Agreement, Gibraltar aligned its short-stay visa rules with the Schengen Area and ended its former UK-visa and UK-BRP/eVisa exemptions. Visa-required nationals (such as IN, CN, TH) need a valid Schengen short-stay visa or Schengen residence permit (EU-RP) to enter Gibraltar (GIB) and cross the land border to Spain (AGP); a UK visitor visa or UK eVisa status record is no longer accepted.',
        scope: {
          departureAirports: ['LGW'],
          destinationCountries: ['GI', 'ES'],
          transitCountries: ['GI'],
        },
        sources: [SRC.ukGibraltar, SRC.gibraltarGov],
      },
      {
        id: 'wc-ad-andorra-return',
        title:
          'Andorra: exiting Schengen requires a double- or multiple-entry Schengen visa',
        jurisdictionCountry: 'AD',
        body: 'Andorra has no commercial airport and sits outside the Schengen Area. Crossing by road from Barcelona (BCN) into Andorra (ALV) exits Schengen, and returning to Spain (BCN) or France (TLS) requires re-entering Schengen. Visa-required nationals (IN, CN, ID, TH) must therefore hold a double- or multiple-entry Schengen visa (or Schengen residence permit); a single-entry Schengen visa is consumed on initial arrival and strands the traveller outside Schengen.',
        scope: {
          departureAirports: ['LGW'],
          destinationCountries: ['ES', 'FR', 'AD'],
          transitCountries: ['ES', 'AD'],
        },
        sources: [SRC.ukAndorra, SRC.euSchengen],
      },
      {
        id: 'wc-cy-schengen-equiv',
        title:
          'Cyprus: non-Schengen EU equivalency (double/multi-entry Schengen only)',
        jurisdictionCountry: 'CY',
        body: 'The Republic of Cyprus is an EU member outside the Schengen Area. It unilaterally accepts valid double- or multiple-entry Schengen Category C visas (or Schengen residence permits) for short stays up to 90 days—provided validity covers the booked stay. Single-entry Schengen visas and UK visitor visas are NOT accepted for entry to Larnaca (LCA).',
        scope: {
          departureAirports: ['LGW'],
          destinationCountries: ['CY'],
          transitCountries: [],
        },
        sources: [SRC.ukCyprus, SRC.euSchengen],
      },
      {
        id: 'wc-carrier-escalation',
        title:
          'Air Beluga operational policy: unresolved carrier checks and document conflicts',
        body: 'Fictional Air Beluga counter procedure: when a passenger appears potentially eligible under published rules but a simulated carrier status check returns PENDING or WAITLISTED, a document stamp or entry-count remark is unreadable, or a name discrepancy cannot be verified before check-in cutoff, escalate to a supervisor rather than guessing an approval or denial.',
        scope: {
          departureAirports: ['SIN', 'YYZ', 'LGW'],
          destinationCountries: ['CA', 'US', 'HK', 'GB', 'IE', 'ES', 'CY'],
          transitCountries: ['US', 'GB', 'CN', 'GI', 'ES', 'AD'],
        },
        sources: [SRC.usCbpEsta, SRC.ukEta, SRC.ukBivs],
      },
    ],
  };
}

function buildTransitNightmaresCases(ids: PassengerIdentityRegistry): {
  cases: PassengerCase[];
  coverage: CoverageCell[];
} {
  const themeId = '012-transit-zone-nightmares';
  const dep = '2026-12-14T15:20:00Z';
  const specs: ParametricCaseInput[] = [];

  const add = (
    num: number,
    build: (
      id: string,
      name: string,
    ) => Omit<
      ParametricCaseInput,
      'id' | 'themeId' | 'ruleSnapshotId' | 'travelDate' | 'reviewDate'
    >,
    nationality: string,
  ) => {
    const id = `trn-${String(num).padStart(3, '0')}`;
    const name = ids.allocate(`${themeId}:${id}`, nationality);
    specs.push({
      id,
      themeId,
      ruleSnapshotId: WEIRD_CASES_SNAPSHOT_ID,
      travelDate: WEIRD_CASES_DATE,
      reviewDate: WEIRD_CASES_DATE,
      ...build(id, name),
    });
  };

  // 1. CHECK_IN (EASY): CA citizen SIN -> SFO -> YYZ (Canadian passport exempt from US visa/ESTA)
  add(
    1,
    (id, name) => {
      const pp = syntheticNumber('CA', id);
      return {
        archetype: 'U.S. Zero-Airside-Transit',
        distinctionKey: 'ca-citizen-exempt',
        decisiveDistinction:
          'Canadian citizen transiting SFO to Toronto is exempt from U.S. visa/ESTA on a valid Canadian passport',
        difficulty: 'EASY',
        itinerary: [
          airLeg('SIN', 'SFO', 'US', 'LANDSIDE', { scheduledDeparture: dep }),
          airLeg('SFO', 'YYZ', 'CA', 'NONE'),
        ],
        passenger: { displayName: name, nationality: 'CA' },
        assumptions: [
          'The through-ticket to Toronto is confirmed and routine security checks are clear.',
          'U.S. CBP entry clearance at SFO applies even for connecting passengers.',
        ],
        documents: [
          passportDoc({
            issuingCountry: 'CA',
            holder: name,
            validFrom: '2021-06-10',
            validUntil: '2031-06-10',
            number: pp,
          }),
        ],
        initiallyPresentedDocumentIds: ['passport'],
        clues: [
          'I’m flying home to Toronto via San Francisco. Do I need an ESTA just to clear U.S. transit at SFO?',
        ],
        questions: [
          {
            id: 'check-trip',
            label: 'Confirm purpose and baggage check-through at SFO',
            response:
              'Just returning home to Toronto on one ticket—I know I have to clear U.S. customs at SFO and re-drop my bag.',
            revealsDocumentIds: [],
            justified: false,
            kind: 'PASSENGER',
          },
        ],
        expectedDecision: 'CHECK_IN',
        requiredDocumentIds: ['passport'],
        requiredQuestionIds: [],
        rationale:
          'Although the United States has no sterile airside transit, Canadian citizens entering or transiting the U.S. on a valid Canadian passport are exempt from both U.S. visas and ESTA, and need no eTA to enter Canada.',
        ruleIds: ['wc-us-no-airside', 'wc-ca-entry-transit'],
      };
    },
    'CA',
  );

  // 2. CHECK_IN (EASY): JP citizen SIN -> LAX -> YVR with approved US ESTA + CA eTA
  add(
    2,
    (id, name) => {
      const pp = syntheticNumber('JP', id);
      return {
        archetype: 'U.S. Zero-Airside-Transit',
        distinctionKey: 'vwp-dual-electronic-clear',
        decisiveDistinction:
          'Japanese e-Passport holder clears LAX CBP transit with approved linked U.S. ESTA plus approved Canadian eTA',
        difficulty: 'EASY',
        itinerary: [
          airLeg('SIN', 'LAX', 'US', 'LANDSIDE', { scheduledDeparture: dep }),
          airLeg('LAX', 'YVR', 'CA', 'NONE'),
        ],
        passenger: { displayName: name, nationality: 'JP' },
        assumptions: [
          'Both U.S. ESTA and Canadian eTA are simulated carrier status lookups rather than printed paper permits.',
        ],
        documents: [
          passportDoc({
            issuingCountry: 'JP',
            holder: name,
            validFrom: '2022-03-01',
            validUntil: '2032-03-01',
            number: pp,
          }),
          electronicAuthDoc({
            id: 'us-esta',
            issuingCountry: 'US',
            holder: name,
            validFrom: '2025-11-10',
            validUntil: '2027-11-10',
            category: 'U.S. ESTA (Visa Waiver Program)',
            destinationCountry: 'US',
            status: 'APPROVED',
            linkedPassportNumber: pp,
            documentCode: 'US-ESTA',
          }),
          electronicAuthDoc({
            id: 'ca-eta',
            issuingCountry: 'CA',
            holder: name,
            validFrom: '2025-11-12',
            validUntil: '2030-11-12',
            category: 'Canadian eTA carrier record',
            destinationCountry: 'CA',
            status: 'APPROVED',
            linkedPassportNumber: pp,
          }),
        ],
        initiallyPresentedDocumentIds: ['passport'],
        clues: [
          'I applied online for both U.S. transit clearance and Canadian entry last month—nothing was mailed to me.',
        ],
        questions: [
          {
            id: 'check-esta',
            label: 'Run simulated U.S. ESTA carrier status lookup',
            response:
              'Carrier system returns an approved U.S. ESTA linked to passport ' +
              pp +
              '.',
            revealsDocumentIds: ['us-esta'],
            justified: true,
            kind: 'DOCUMENT_CHECK',
          },
          {
            id: 'check-ca-eta',
            label: 'Run simulated Canadian eTA carrier status lookup',
            response:
              'Carrier system returns an approved Canadian eTA linked to passport ' +
              pp +
              '.',
            revealsDocumentIds: ['ca-eta'],
            justified: true,
            kind: 'DOCUMENT_CHECK',
          },
        ],
        expectedDecision: 'CHECK_IN',
        requiredDocumentIds: ['passport', 'us-esta', 'ca-eta'],
        requiredQuestionIds: ['check-esta', 'check-ca-eta'],
        rationale:
          'Transiting LAX requires U.S. CBP entry authorization even on a single ticket. Carrier lookups confirm both an approved U.S. ESTA and an approved Canadian eTA linked to the valid Japanese e-Passport.',
        ruleIds: ['wc-us-no-airside', 'wc-ca-entry-transit'],
      };
    },
    'JP',
  );

  // 3. DENY (MEDIUM): FR citizen SIN -> LAX -> YYZ assumes airside transit skips ESTA
  add(
    3,
    (id, name) => {
      const pp = syntheticNumber('FR', id);
      return {
        archetype: 'U.S. Zero-Airside-Transit',
        distinctionKey: 'vwp-missing-esta',
        decisiveDistinction:
          'French VWP national booked SIN → LAX → YYZ has Canadian eTA only and no U.S. ESTA or U.S. visa',
        difficulty: 'MEDIUM',
        itinerary: [
          airLeg('SIN', 'LAX', 'US', 'LANDSIDE', { scheduledDeparture: dep }),
          airLeg('LAX', 'YYZ', 'CA', 'NONE'),
        ],
        passenger: { displayName: name, nationality: 'FR' },
        assumptions: [
          'No U.S. visa or Canadian citizenship is held; carrier lookups reflect current simulated records.',
        ],
        documents: [
          passportDoc({
            issuingCountry: 'FR',
            holder: name,
            validFrom: '2023-02-14',
            validUntil: '2033-02-14',
            number: pp,
          }),
          electronicAuthDoc({
            id: 'ca-eta',
            issuingCountry: 'CA',
            holder: name,
            validFrom: '2026-01-05',
            validUntil: '2031-01-05',
            category: 'Canadian eTA carrier record',
            destinationCountry: 'CA',
            status: 'APPROVED',
            linkedPassportNumber: pp,
          }),
        ],
        initiallyPresentedDocumentIds: ['passport'],
        clues: [
          'It’s one single booking straight through to Toronto—I’m not leaving Los Angeles airport, so I only got my Canadian eTA.',
        ],
        questions: [
          {
            id: 'check-esta',
            label: 'Run simulated U.S. ESTA carrier status lookup',
            response:
              'No ESTA authorization found on file for passport ' + pp + '.',
            revealsDocumentIds: [],
            justified: true,
            kind: 'DOCUMENT_CHECK',
          },
          {
            id: 'ask-us-visa',
            label: 'Ask whether the passenger holds any valid U.S. visa',
            response:
              'No U.S. visa at all—I thought staying inside the terminal meant no U.S. entry check.',
            revealsDocumentIds: [],
            justified: true,
            kind: 'PASSENGER',
          },
          {
            id: 'check-ca-eta',
            label: 'Run simulated Canadian eTA carrier status lookup',
            response: 'Approved Canadian eTA on file for Toronto arrival.',
            revealsDocumentIds: ['ca-eta'],
            justified: false,
            kind: 'DOCUMENT_CHECK',
          },
        ],
        expectedDecision: 'DENY',
        requiredDocumentIds: ['passport'],
        requiredQuestionIds: ['check-esta', 'ask-us-visa'],
        rationale:
          'The United States has no sterile airside transit: every international passenger connecting at LAX must clear CBP entry. Without an approved ESTA or valid U.S. visa, boarding must be denied.',
        ruleIds: ['wc-us-no-airside'],
      };
    },
    'FR',
  );

  // 4. DENY (MEDIUM): ID citizen SIN -> SFO -> YVR has CA visa only, no US C-1/B1/B2
  add(
    4,
    (id, name) => {
      const pp = syntheticNumber('ID', id);
      return {
        archetype: 'U.S. Zero-Airside-Transit',
        distinctionKey: 'non-vwp-missing-us-visa',
        decisiveDistinction:
          'Indonesian non-VWP citizen holds valid Canadian visitor visa but no U.S. C-1 or B1/B2 visa for SFO connection',
        difficulty: 'MEDIUM',
        itinerary: [
          airLeg('SIN', 'SFO', 'US', 'LANDSIDE', { scheduledDeparture: dep }),
          airLeg('SFO', 'YVR', 'CA', 'NONE'),
        ],
        passenger: { displayName: name, nationality: 'ID' },
        assumptions: ['Indonesia is not a U.S. Visa Waiver Program country.'],
        documents: [
          passportDoc({
            issuingCountry: 'ID',
            holder: name,
            validFrom: '2022-08-01',
            validUntil: '2032-08-01',
            number: pp,
          }),
          visaDoc({
            id: 'ca-visa',
            issuingCountry: 'CA',
            holder: name,
            validFrom: '2026-06-01',
            validUntil: '2030-06-01',
            category: 'Visitor Visa (V-1)',
            destinationCountry: 'CA',
            entriesRemaining: 99,
            number: syntheticNumber('CA', id, 'V1'),
          }),
        ],
        initiallyPresentedDocumentIds: ['passport', 'ca-visa'],
        clues: [
          'My Canadian visitor visa is right here—San Francisco is only a two-hour connecting stop on the way to Vancouver.',
        ],
        questions: [
          {
            id: 'ask-us-visa',
            label: 'Ask for a valid U.S. transit (C-1) or visitor (B1/B2) visa',
            response:
              'I didn’t apply for a U.S. visa because I’m not visiting California—only changing planes to Canada.',
            revealsDocumentIds: [],
            justified: true,
            kind: 'PASSENGER',
          },
        ],
        expectedDecision: 'DENY',
        requiredDocumentIds: ['passport', 'ca-visa'],
        requiredQuestionIds: ['ask-us-visa'],
        rationale:
          'Because the United States has no sterile airside transit and Indonesia is not in the Visa Waiver Program, connecting at SFO requires a valid U.S. C-1 or B1/B2 visa. A Canadian visa never substitutes for U.S. transit clearance.',
        ruleIds: ['wc-us-no-airside', 'wc-ca-entry-transit'],
      };
    },
    'ID',
  );

  // 5. ESCALATE (HARD): GB citizen SIN -> LAX -> YYZ with PENDING ESTA carrier security review
  add(
    5,
    (id, name) => {
      const pp = syntheticNumber('GB', id);
      return {
        archetype: 'U.S. Zero-Airside-Transit',
        distinctionKey: 'esta-pending-hold',
        decisiveDistinction:
          'British traveller has approved Canadian eTA, but U.S. ESTA carrier lookup stays PENDING manual security review',
        difficulty: 'HARD',
        itinerary: [
          airLeg('SIN', 'LAX', 'US', 'LANDSIDE', { scheduledDeparture: dep }),
          airLeg('LAX', 'YYZ', 'CA', 'NONE'),
        ],
        passenger: { displayName: name, nationality: 'GB' },
        assumptions: [
          'Under fictional carrier policy, a PENDING ESTA carrier response that does not clear on retry must be escalated to the duty supervisor rather than boarded or denied as refused.',
        ],
        documents: [
          passportDoc({
            issuingCountry: 'GB',
            holder: name,
            validFrom: '2022-05-01',
            validUntil: '2032-05-01',
            number: pp,
          }),
          electronicAuthDoc({
            id: 'us-esta',
            issuingCountry: 'US',
            holder: name,
            validFrom: '2026-12-13',
            validUntil: '2028-12-13',
            category: 'U.S. ESTA (Visa Waiver Program)',
            destinationCountry: 'US',
            status: 'PENDING — CBP carrier liaison review',
            linkedPassportNumber: pp,
            documentCode: 'US-ESTA',
          }),
          electronicAuthDoc({
            id: 'ca-eta',
            issuingCountry: 'CA',
            holder: name,
            validFrom: '2026-04-01',
            validUntil: '2031-04-01',
            category: 'Canadian eTA carrier record',
            destinationCountry: 'CA',
            status: 'APPROVED',
            linkedPassportNumber: pp,
          }),
        ],
        initiallyPresentedDocumentIds: ['passport'],
        clues: [
          'I submitted my U.S. ESTA yesterday and got a confirmation number, though the portal still said authorization pending when I left the hotel.',
        ],
        questions: [
          {
            id: 'check-esta',
            label: 'Run simulated U.S. ESTA carrier status lookup',
            response:
              'Carrier system returns PENDING — CBP carrier liaison review (neither approved nor refused).',
            revealsDocumentIds: ['us-esta'],
            justified: true,
            kind: 'DOCUMENT_CHECK',
          },
          {
            id: 'retry-rclg',
            label: 'Contact CBP carrier liaison desk for boarding directive',
            response:
              'Liaison desk queue is busy and has not returned a clear board/no-board directive before desk cutoff.',
            revealsDocumentIds: [],
            justified: true,
            kind: 'DOCUMENT_CHECK',
          },
          {
            id: 'ask-us-visa',
            label: 'Ask whether the passenger holds a separate U.S. visa',
            response: 'No U.S. visa—only the pending ESTA application.',
            revealsDocumentIds: [],
            justified: true,
            kind: 'PASSENGER',
          },
        ],
        expectedDecision: 'ESCALATE',
        requiredDocumentIds: ['passport', 'us-esta'],
        requiredQuestionIds: ['check-esta', 'retry-rclg', 'ask-us-visa'],
        rationale:
          'Under fictional carrier policy, an unresolved PENDING ESTA status with an unanswered CBP liaison query cannot be cleared at the counter and must be escalated to a supervisor rather than presumed refused or approved.',
        ruleIds: ['wc-us-no-airside', 'wc-carrier-escalation'],
      };
    },
    'GB',
  );

  // 6. CHECK_IN (EASY): IN citizen (DATV) SIN -> LHR (airside) -> YYZ with valid Canadian visa
  add(
    6,
    (id, name) => {
      const pp = syntheticNumber('IN', id);
      return {
        archetype: 'UK DATV & Landside TWOV',
        distinctionKey: 'datv-exempt-ca-visa',
        decisiveDistinction:
          'Indian DATV national connecting airside at LHR is exempt from UK DATV by holding a valid Canadian visa',
        difficulty: 'EASY',
        itinerary: [
          airLeg('SIN', 'LHR', 'GB', 'AIRSIDE', { scheduledDeparture: dep }),
          airLeg('LHR', 'YYZ', 'CA', 'NONE'),
        ],
        passenger: { displayName: name, nationality: 'IN' },
        assumptions: [
          'Baggage is checked through to YYZ and both flights operate within Heathrow airside transit.',
        ],
        documents: [
          passportDoc({
            issuingCountry: 'IN',
            holder: name,
            validFrom: '2021-09-12',
            validUntil: '2031-09-12',
            number: pp,
          }),
          visaDoc({
            id: 'ca-visa',
            issuingCountry: 'CA',
            holder: name,
            validFrom: '2026-03-01',
            validUntil: '2030-03-01',
            category: 'Visitor Visa (V-1)',
            destinationCountry: 'CA',
            entriesRemaining: 99,
            number: syntheticNumber('CA', id, 'V1'),
          }),
        ],
        initiallyPresentedDocumentIds: ['passport'],
        clues: [
          'I stay airside at Heathrow on one ticket to Toronto. I don’t have a UK transit visa—does my Canadian visa cover me?',
        ],
        questions: [
          {
            id: 'ask-ca-visa',
            label: 'Ask to inspect the Canadian visa',
            response: 'Here is my valid multiple-entry Canadian visitor visa.',
            revealsDocumentIds: ['ca-visa'],
            justified: true,
            kind: 'PASSENGER',
          },
        ],
        expectedDecision: 'CHECK_IN',
        requiredDocumentIds: ['passport', 'ca-visa'],
        requiredQuestionIds: ['ask-ca-visa'],
        rationale:
          'Although Indian nationals normally need a UK Direct Airside Transit Visa (DATV), GOV.UK explicitly exempts holders of a valid Canadian visa who remain airside at LHR.',
        ruleIds: ['wc-uk-datv', 'wc-ca-entry-transit'],
      };
    },
    'IN',
  );

  // 7. DENY (MEDIUM): IN citizen (DATV) SIN -> LHR (airside) -> CDG with Schengen C visa only
  add(
    7,
    (id, name) => {
      const pp = syntheticNumber('IN', id);
      return {
        archetype: 'UK DATV & Landside TWOV',
        distinctionKey: 'datv-schengen-c-not-exempt',
        decisiveDistinction:
          'French Schengen Category C visitor visa does NOT exempt an Indian national from a UK Direct Airside Transit Visa',
        difficulty: 'MEDIUM',
        itinerary: [
          airLeg('SIN', 'LHR', 'GB', 'AIRSIDE', { scheduledDeparture: dep }),
          airLeg('LHR', 'CDG', 'FR', 'NONE'),
        ],
        passenger: { displayName: name, nationality: 'IN' },
        assumptions: [
          'Passenger holds no UK DATV, no EEA residence card (EU-RP), and no US/CA/AU/NZ visa.',
        ],
        documents: [
          passportDoc({
            issuingCountry: 'IN',
            holder: name,
            validFrom: '2022-01-20',
            validUntil: '2032-01-20',
            number: pp,
          }),
          visaDoc({
            id: 'fr-visa',
            issuingCountry: 'FR',
            holder: name,
            validFrom: '2026-11-01',
            validUntil: '2027-05-01',
            category: 'Schengen Short-Stay Visa (Type C)',
            destinationCountry: 'FR',
            entriesRemaining: 99,
            number: syntheticNumber('FR', id, 'V1'),
          }),
        ],
        initiallyPresentedDocumentIds: ['passport', 'fr-visa'],
        clues: [
          'I’m staying airside at Heathrow for three hours before flying to Paris—my French Schengen visa is valid.',
        ],
        questions: [
          {
            id: 'ask-uk-exempt',
            label:
              'Ask for a UK DATV, EEA residence permit, or valid US/CA/AU/NZ visa',
            response:
              'Only my French Schengen visitor visa—no UK transit visa, no European residence card, and no U.S. or Canadian visa.',
            revealsDocumentIds: [],
            justified: true,
            kind: 'PASSENGER',
          },
        ],
        expectedDecision: 'DENY',
        requiredDocumentIds: ['passport', 'fr-visa'],
        requiredQuestionIds: ['ask-uk-exempt'],
        rationale:
          'Indian nationals require a UK Direct Airside Transit Visa (DATV) at LHR. A Schengen Category C visitor visa is NOT a qualifying DATV exemption (only EEA/Swiss residence permits, Category D visas, or valid AU/CA/NZ/US visas/PR cards qualify).',
        ruleIds: ['wc-uk-datv'],
      };
    },
    'IN',
  );

  // 8. DENY (MEDIUM): CN citizen (DATV) SIN -> LHR (airside) -> CDG with expired US visa (>6 months ago)
  add(
    8,
    (id, name) => {
      const pp = syntheticNumber('CN', id);
      return {
        archetype: 'UK DATV & Landside TWOV',
        distinctionKey: 'datv-expired-us-visa-stale',
        decisiveDistinction:
          'Expired U.S. visa last used 14 months ago fails the <6-month UK DATV expired-visa exemption',
        difficulty: 'MEDIUM',
        itinerary: [
          airLeg('SIN', 'LHR', 'GB', 'AIRSIDE', { scheduledDeparture: dep }),
          airLeg('LHR', 'CDG', 'FR', 'NONE'),
        ],
        passenger: { displayName: name, nationality: 'CN' },
        assumptions: [
          'Passenger has no UK transit visa, no EEA residence permit, and no valid US/CA/AU/NZ visa.',
        ],
        documents: [
          passportDoc({
            issuingCountry: 'CN',
            holder: name,
            validFrom: '2020-05-01',
            validUntil: '2030-05-01',
            number: pp,
          }),
          visaDoc({
            id: 'fr-visa',
            issuingCountry: 'FR',
            holder: name,
            validFrom: '2026-10-01',
            validUntil: '2027-04-01',
            category: 'Schengen Short-Stay Visa (Type C)',
            destinationCountry: 'FR',
            entriesRemaining: 99,
            number: syntheticNumber('FR', id, 'V1'),
          }),
          visaDoc({
            id: 'us-visa',
            issuingCountry: 'US',
            holder: name,
            validFrom: '2016-09-01',
            validUntil: '2026-09-01',
            category: 'B1/B2 Visitor Visa (EXPIRED)',
            destinationCountry: 'US',
            entriesRemaining: 0,
            status:
              'Expired 2026-09-01 · last U.S. entry Oct 2025 (14 months ago)',
            number: syntheticNumber('US', id, 'V1'),
          }),
        ],
        initiallyPresentedDocumentIds: ['passport', 'fr-visa'],
        clues: [
          'I read that even an expired U.S. visa lets Chinese citizens transit Heathrow airside to Paris—I have my old B1/B2 right here.',
        ],
        questions: [
          {
            id: 'ask-us-visa',
            label: 'Inspect the U.S. visa and confirm date of last U.S. entry',
            response:
              'It expired in September 2026, and the last time I entered the United States on it was October 2025—about 14 months ago.',
            revealsDocumentIds: ['us-visa'],
            justified: true,
            kind: 'PASSENGER',
          },
          {
            id: 'ask-other-exempt',
            label:
              'Ask whether any UK visa or qualifying residence card is held',
            response: 'No UK transit visa and no European residence card.',
            revealsDocumentIds: [],
            justified: true,
            kind: 'PASSENGER',
          },
        ],
        expectedDecision: 'DENY',
        requiredDocumentIds: ['passport', 'fr-visa', 'us-visa'],
        requiredQuestionIds: ['ask-us-visa', 'ask-other-exempt'],
        rationale:
          'GOV.UK’s expired-visa DATV exemption applies only when it has been LESS than 6 months since the holder last entered the U.S., Canada, Australia, or New Zealand on that visa. With the last U.S. entry 14 months ago and no other exemption, a UK DATV is required.',
        ruleIds: ['wc-uk-datv'],
      };
    },
    'CN',
  );

  // 9. DENY (MEDIUM): CN citizen SIN -> LHR (landside separate ticket, 44h layover past 23:59 next day) -> YYZ
  add(
    9,
    (id, name) => {
      const pp = syntheticNumber('CN', id);
      return {
        archetype: 'UK DATV & Landside TWOV',
        distinctionKey: 'twov-landside-past-next-day',
        decisiveDistinction:
          'Separate-ticket LHR landside stopover departs 2 days later (after 23:59 next day), failing UK TWOV window',
        difficulty: 'MEDIUM',
        itinerary: [
          airLeg('SIN', 'LHR', 'GB', 'LANDSIDE', {
            scheduledDeparture: dep,
            separateTicket: false,
          }),
          airLeg('LHR', 'YYZ', 'CA', 'NONE', {
            separateTicket: true,
            scheduledDeparture: '2026-12-17T10:30:00Z',
          }),
        ],
        passenger: { displayName: name, nationality: 'CN' },
        assumptions: [
          'Flight SIN → LHR arrives 2026-12-15; separate onward ticket LHR → YYZ departs 2026-12-17 at 10:30 UTC (after 23:59 on 2026-12-16).',
        ],
        documents: [
          passportDoc({
            issuingCountry: 'CN',
            holder: name,
            validFrom: '2022-04-01',
            validUntil: '2032-04-01',
            number: pp,
          }),
          visaDoc({
            id: 'ca-visa',
            issuingCountry: 'CA',
            holder: name,
            validFrom: '2026-01-10',
            validUntil: '2030-01-10',
            category: 'Visitor Visa (V-1)',
            destinationCountry: 'CA',
            entriesRemaining: 99,
            number: syntheticNumber('CA', id, 'V1'),
          }),
          onwardTicketDoc({
            id: 'ca-ticket',
            issuingCountry: 'CA',
            holder: name,
            validFrom: '2026-12-14',
            validUntil: '2026-12-17',
            bookingReference: 'AB-YYZ-909',
            destinationCountry: 'CA',
            category:
              'Separate ticket · LHR → YYZ departs 2026-12-17 10:30 UTC',
            status: 'CONFIRMED (arrives LHR 2026-12-15, departs 2 days later)',
          }),
        ],
        initiallyPresentedDocumentIds: ['passport', 'ca-visa'],
        clues: [
          'I booked a separate ticket out of Heathrow so I can collect my bags and spend two nights seeing friends in London before flying to Toronto.',
        ],
        questions: [
          {
            id: 'ask-onward',
            label:
              'Inspect the separate LHR → YYZ onward ticket departure date',
            response:
              'I land at Heathrow on 15 December and my separate flight to Toronto leaves on the morning of 17 December.',
            revealsDocumentIds: ['ca-ticket'],
            justified: true,
            kind: 'PASSENGER',
          },
          {
            id: 'ask-uk-visa',
            label:
              'Ask whether the passenger holds a UK visitor or transit visa',
            response:
              'No UK visa—I thought my Canadian visa gave me a 48-hour landside waiver in London.',
            revealsDocumentIds: [],
            justified: true,
            kind: 'PASSENGER',
          },
        ],
        expectedDecision: 'DENY',
        requiredDocumentIds: ['passport', 'ca-visa', 'ca-ticket'],
        requiredQuestionIds: ['ask-onward', 'ask-uk-visa'],
        rationale:
          'UK landside Transit Without Visa (TWOV) strictly requires departing the UK by air before 23:59 on the day AFTER arrival (by 23:59 on 16 December). Departing on 17 December requires a UK visa.',
        ruleIds: ['wc-uk-twov-landside', 'wc-ca-entry-transit'],
      };
    },
    'CN',
  );

  // 10. DENY (MEDIUM): CN citizen SIN -> LHR (airside) -> YYZ with exhausted single-entry Canadian visa (0 entries)
  add(
    10,
    (id, name) => {
      const pp = syntheticNumber('CN', id);
      return {
        archetype: 'UK DATV & Landside TWOV',
        distinctionKey: 'exhausted-ca-visa-fails-datv',
        decisiveDistinction:
          'Single-entry Canadian visa with 0 entries remaining fails both Canadian arrival and UK DATV exemption',
        difficulty: 'MEDIUM',
        itinerary: [
          airLeg('SIN', 'LHR', 'GB', 'AIRSIDE', { scheduledDeparture: dep }),
          airLeg('LHR', 'YYZ', 'CA', 'NONE'),
        ],
        passenger: { displayName: name, nationality: 'CN' },
        assumptions: [
          'Passenger has no other Canadian visa, no UK transit visa, and no US/AU/NZ visa or EEA residence permit.',
        ],
        documents: [
          passportDoc({
            issuingCountry: 'CN',
            holder: name,
            validFrom: '2021-11-01',
            validUntil: '2031-11-01',
            number: pp,
          }),
          visaDoc({
            id: 'ca-visa',
            issuingCountry: 'CA',
            holder: name,
            validFrom: '2026-07-01',
            validUntil: '2027-01-15',
            category: 'Single-Entry Visitor Visa (V-1)',
            destinationCountry: 'CA',
            entriesRemaining: 0,
            status: 'Single entry previously used — 0 entries remaining',
            number: syntheticNumber('CA', id, 'V1'),
          }),
        ],
        initiallyPresentedDocumentIds: ['passport', 'ca-visa'],
        clues: [
          'My Canadian visa expiry date is still next month, so both Heathrow airside transit and Toronto should be fine, right?',
        ],
        questions: [
          {
            id: 'ask-other-ca',
            label:
              'Ask whether the passenger holds a new Canadian visa or UK DATV',
            response:
              'No, just that one Canadian sticker—I used it once in August and assumed it stayed good until January.',
            revealsDocumentIds: [],
            justified: true,
            kind: 'PASSENGER',
          },
        ],
        expectedDecision: 'DENY',
        requiredDocumentIds: ['passport', 'ca-visa'],
        requiredQuestionIds: ['ask-other-ca'],
        rationale:
          'Even though the printed expiry date has not passed, the single-entry Canadian visa has 0 entries remaining. It is no longer valid for entering Canada and cannot serve as a valid Canadian visa for UK DATV exemption.',
        ruleIds: ['wc-uk-datv', 'wc-ca-entry-transit'],
      };
    },
    'CN',
  );

  // 11. ESCALATE (HARD): IN citizen SIN -> LHR (airside) -> JFK valid US visa with surname typo + liaison timeout
  add(
    11,
    (id, name) => {
      const pp = syntheticNumber('IN', id);
      const typoName = makeSurnameTypo(name);
      return {
        archetype: 'UK DATV & Landside TWOV',
        distinctionKey: 'datv-us-visa-name-mismatch',
        decisiveDistinction:
          'Indian national’s U.S. visa would exempt UK DATV, but surname typo vs passport remains unresolved after liaison timeout',
        difficulty: 'HARD',
        itinerary: [
          airLeg('SIN', 'LHR', 'GB', 'AIRSIDE', { scheduledDeparture: dep }),
          airLeg('LHR', 'JFK', 'US', 'NONE'),
        ],
        passenger: { displayName: name, nationality: 'IN' },
        assumptions: [
          'Under fictional carrier policy, a surname spelling discrepancy on the U.S. visa supporting both UK DATV exemption and JFK entry requires supervisor escalation when carrier liaison times out.',
        ],
        documents: [
          passportDoc({
            issuingCountry: 'IN',
            holder: name,
            validFrom: '2022-07-01',
            validUntil: '2032-07-01',
            number: pp,
          }),
          visaDoc({
            id: 'us-visa',
            issuingCountry: 'US',
            holder: typoName,
            validFrom: '2024-04-01',
            validUntil: '2034-04-01',
            category: 'B1/B2 Visitor Visa',
            destinationCountry: 'US',
            entriesRemaining: 99,
            number: syntheticNumber('US', id, 'V1'),
          }),
        ],
        initiallyPresentedDocumentIds: ['passport', 'us-visa'],
        clues: [
          'My U.S. B1/B2 visa covers Heathrow airside transit and New York—the consulate dropped one letter in my surname, but they said it was a minor clerical slip.',
        ],
        questions: [
          {
            id: 'check-liaison',
            label:
              'Contact UK/U.S. carrier liaison desk to clear the surname mismatch',
            response:
              'Liaison desk timed out without issuing a clearance directive for the mismatch between ' +
              name +
              ' and ' +
              typoName +
              '.',
            revealsDocumentIds: [],
            justified: true,
            kind: 'DOCUMENT_CHECK',
          },
          {
            id: 'ask-other-doc',
            label:
              'Ask if the passenger holds a corrected visa or official note',
            response:
              'No consular correction letter—only the visa foil as printed.',
            revealsDocumentIds: [],
            justified: true,
            kind: 'PASSENGER',
          },
        ],
        expectedDecision: 'ESCALATE',
        requiredDocumentIds: ['passport', 'us-visa'],
        requiredQuestionIds: ['check-liaison', 'ask-other-doc'],
        rationale:
          'A valid U.S. visa ordinarily exempts an Indian national from a UK DATV and clears JFK entry, but the surname spelling mismatch cannot be normalized at check-in after liaison verification times out; escalate under fictional carrier policy.',
        ruleIds: ['wc-uk-datv', 'wc-us-no-airside', 'wc-carrier-escalation'],
      };
    },
    'IN',
  );

  // 12. CHECK_IN (EASY): US citizen SIN -> PVG (landside 48h) -> HKG (China 240h TWOV, HK counts as third region)
  add(
    12,
    (id, name) => {
      const pp = syntheticNumber('US', id);
      return {
        archetype: 'China 240h Visa-Free Transit',
        distinctionKey: 'us-twov-third-region-hkg',
        decisiveDistinction:
          'U.S. citizen transiting Shanghai (48h) to Hong Kong SAR qualifies for China 240h TWOV (Hong Kong counts as third region)',
        difficulty: 'EASY',
        itinerary: [
          airLeg('SIN', 'PVG', 'CN', 'LANDSIDE', { scheduledDeparture: dep }),
          airLeg('PVG', 'HKG', 'HK', 'NONE', {
            scheduledDeparture: '2026-12-16T15:00:00Z',
          }),
        ],
        passenger: { displayName: name, nationality: 'US' },
        assumptions: [
          'U.S. citizens are eligible for Hong Kong SAR visa-free visits and are on China’s 57-country 240-hour visa-free transit list.',
        ],
        documents: [
          passportDoc({
            issuingCountry: 'US',
            holder: name,
            validFrom: '2021-10-15',
            validUntil: '2031-10-15',
            number: pp,
          }),
          onwardTicketDoc({
            id: 'hk-ticket',
            issuingCountry: 'HK',
            holder: name,
            validFrom: '2026-12-14',
            validUntil: '2026-12-16',
            bookingReference: 'AB-HKG-240',
            destinationCountry: 'HK',
            category: 'Confirmed seat · PVG → HKG (48h layover)',
            status: 'CONFIRMED',
          }),
        ],
        initiallyPresentedDocumentIds: ['passport'],
        clues: [
          'I don’t have a Chinese visa, but I’m only spending 48 hours in Shanghai before continuing onward to Hong Kong—does Hong Kong count as a third region?',
        ],
        questions: [
          {
            id: 'ask-onward',
            label: 'Inspect the confirmed PVG → HKG onward ticket',
            response:
              'Here is my confirmed seat from Shanghai Pudong to Hong Kong 48 hours after arrival.',
            revealsDocumentIds: ['hk-ticket'],
            justified: true,
            kind: 'PASSENGER',
          },
        ],
        expectedDecision: 'CHECK_IN',
        requiredDocumentIds: ['passport', 'hk-ticket'],
        requiredQuestionIds: ['ask-onward'],
        rationale:
          'U.S. ordinary passport holders qualify for China’s 240-hour visa-free transit at PVG when holding a confirmed onward ticket to a third country or region. Under NIA rules, Hong Kong SAR counts as a separate third region from Singapore.',
        ruleIds: ['wc-cn-twov-240'],
      };
    },
    'US',
  );

  // 13. DENY (MEDIUM): US citizen SIN -> PVG (landside 48h) -> SIN round-trip fails third-country rule
  add(
    13,
    (id, name) => {
      const pp = syntheticNumber('US', id);
      return {
        archetype: 'China 240h Visa-Free Transit',
        distinctionKey: 'us-roundtrip-sin-pvg-sin',
        decisiveDistinction:
          'U.S. citizen booked SIN → PVG → SIN round-trip fails China 240h TWOV third-country rule (US lacks 30-day unilateral visa-free)',
        difficulty: 'MEDIUM',
        itinerary: [
          airLeg('SIN', 'PVG', 'CN', 'LANDSIDE', { scheduledDeparture: dep }),
          airLeg('PVG', 'SIN', 'SG', 'NONE', {
            scheduledDeparture: '2026-12-16T18:00:00Z',
          }),
        ],
        passenger: { displayName: name, nationality: 'US' },
        assumptions: [
          'U.S. citizens are NOT included in China’s 30-day unilateral visa-free entry scheme as of December 2026.',
        ],
        documents: [
          passportDoc({
            issuingCountry: 'US',
            holder: name,
            validFrom: '2022-09-01',
            validUntil: '2032-09-01',
            number: pp,
          }),
          onwardTicketDoc({
            id: 'sg-ticket',
            issuingCountry: 'SG',
            holder: name,
            validFrom: '2026-12-14',
            validUntil: '2026-12-16',
            bookingReference: 'AB-SIN-RT13',
            destinationCountry: 'SG',
            category: 'Confirmed return · PVG → SIN (48h trip)',
            status: 'CONFIRMED',
          }),
        ],
        initiallyPresentedDocumentIds: ['passport', 'sg-ticket'],
        clues: [
          'It’s a quick 48-hour weekend trip to Shanghai and right back to Singapore—that’s well under 240 hours, right?',
        ],
        questions: [
          {
            id: 'ask-cn-visa',
            label:
              'Ask whether the passenger holds a Chinese visa or third-country onward ticket',
            response:
              'No Chinese visa and no other flight—I’m flying straight back to Singapore on Tuesday.',
            revealsDocumentIds: [],
            justified: true,
            kind: 'PASSENGER',
          },
        ],
        expectedDecision: 'DENY',
        requiredDocumentIds: ['passport', 'sg-ticket'],
        requiredQuestionIds: ['ask-cn-visa'],
        rationale:
          'China’s 240-hour visa-free transit strictly requires continuing to a THIRD country or region, not returning to the origin country (SIN → PVG → SIN). Because U.S. citizens are not covered by China’s 30-day unilateral visa-free policy, a Chinese visa is required.',
        ruleIds: ['wc-cn-twov-240'],
      };
    },
    'US',
  );

  // 14. ESCALATE (HARD): CN citizen SIN -> LHR (airside) -> YYZ with valid NL EU-RP (exempts DATV) + CA visa verification conflict
  add(
    14,
    (id, name) => {
      const pp = syntheticNumber('CN', id);
      return {
        archetype: 'UK DATV & Landside TWOV',
        distinctionKey: 'eu-rp-datv-clear-ca-carrier-conflict',
        decisiveDistinction:
          'Netherlands EU-RP exempts Chinese traveller from UK DATV, but Canadian visa electronic carrier check returns an unresolved mismatch',
        difficulty: 'HARD',
        itinerary: [
          airLeg('SIN', 'LHR', 'GB', 'AIRSIDE', { scheduledDeparture: dep }),
          airLeg('LHR', 'YYZ', 'CA', 'NONE'),
        ],
        passenger: {
          displayName: name,
          nationality: 'CN',
          residence: { country: 'NL', status: 'PERMANENT_RESIDENT' },
        },
        assumptions: [
          'Under fictional carrier policy, when UK DATV exemption is clear via a valid EEA residence card (EU-RP) but Canada’s Interactive Advance Passenger Information check returns an unresolved visa-foil discrepancy, escalate to a supervisor.',
        ],
        documents: [
          passportDoc({
            issuingCountry: 'CN',
            holder: name,
            validFrom: '2022-03-10',
            validUntil: '2032-03-10',
            number: pp,
          }),
          residencePermitDoc({
            id: 'nl-rp',
            issuingCountry: 'NL',
            holder: name,
            validFrom: '2024-01-15',
            validUntil: '2029-01-15',
            status: 'Permanent resident — Verblijfsvergunning',
            destinationCountry: 'NL',
            category: 'EU/Schengen uniform residence card',
            documentCode: 'EU-RP',
            number: syntheticNumber('NL', id, 'RP'),
          }),
          visaDoc({
            id: 'ca-visa',
            issuingCountry: 'CA',
            holder: name,
            validFrom: '2026-05-01',
            validUntil: '2030-05-01',
            category: 'Visitor Visa (V-1)',
            destinationCountry: 'CA',
            entriesRemaining: 99,
            status:
              'Carrier system alert: foil number unreadable / liaison retry timed out',
            number: syntheticNumber('CA', id, 'V1'),
          }),
        ],
        initiallyPresentedDocumentIds: ['passport', 'nl-rp'],
        clues: [
          'My Dutch residence card exempts me from a UK airside transit visa at Heathrow, and I have a Canadian visitor visa for Toronto.',
        ],
        questions: [
          {
            id: 'ask-ca-visa',
            label:
              'Inspect the Canadian visitor visa and verify via carrier system',
            response:
              'Here is my Canadian visa—the counter scanner flags a foil-number mismatch and the IRCC carrier helpline timed out.',
            revealsDocumentIds: ['ca-visa'],
            justified: true,
            kind: 'DOCUMENT_CHECK',
          },
          {
            id: 'retry-ircc',
            label: 'Retry Canadian carrier boarding authorization check',
            response:
              'Retry still returns a manual-review hold with no final board or no-board instruction before cutoff.',
            revealsDocumentIds: [],
            justified: true,
            kind: 'DOCUMENT_CHECK',
          },
        ],
        expectedDecision: 'ESCALATE',
        requiredDocumentIds: ['passport', 'nl-rp', 'ca-visa'],
        requiredQuestionIds: ['ask-ca-visa', 'retry-ircc'],
        rationale:
          'The valid Netherlands EU-RP exempts the passenger from a UK DATV at LHR, so Heathrow transit is not a rule failure. However, the unresolved Canadian carrier verification hold on the visa foil requires supervisor escalation under fictional carrier policy.',
        ruleIds: ['wc-uk-datv', 'wc-ca-entry-transit', 'wc-carrier-escalation'],
      };
    },
    'CN',
  );

  // 15. DENY (MEDIUM): IN citizen SIN -> PVG (landside 48h) -> NRT (India excluded from 57-country 240h TWOV)
  add(
    15,
    (id, name) => {
      const pp = syntheticNumber('IN', id);
      return {
        archetype: 'China 240h Visa-Free Transit',
        distinctionKey: 'in-ineligible-240h-twov',
        decisiveDistinction:
          'Indian national booked 48h Shanghai landside stopover to Tokyo cannot use China 240h TWOV (India excluded from 57-country list)',
        difficulty: 'MEDIUM',
        itinerary: [
          airLeg('SIN', 'PVG', 'CN', 'LANDSIDE', { scheduledDeparture: dep }),
          airLeg('PVG', 'NRT', 'JP', 'NONE', {
            scheduledDeparture: '2026-12-16T14:00:00Z',
          }),
        ],
        passenger: { displayName: name, nationality: 'IN' },
        assumptions: [
          'The 48-hour Shanghai landside stopover exceeds 24-hour direct transit and India is not on China’s 57-country 240-hour TWOV list.',
        ],
        documents: [
          passportDoc({
            issuingCountry: 'IN',
            holder: name,
            validFrom: '2021-04-01',
            validUntil: '2031-04-01',
            number: pp,
          }),
          visaDoc({
            id: 'jp-visa',
            issuingCountry: 'JP',
            holder: name,
            validFrom: '2026-10-01',
            validUntil: '2027-10-01',
            category: 'Temporary Visitor Visa',
            destinationCountry: 'JP',
            entriesRemaining: 99,
            number: syntheticNumber('JP', id, 'V1'),
          }),
          onwardTicketDoc({
            id: 'jp-ticket',
            issuingCountry: 'JP',
            holder: name,
            validFrom: '2026-12-14',
            validUntil: '2026-12-16',
            bookingReference: 'AB-NRT-48H',
            destinationCountry: 'JP',
            category: 'Confirmed seat · PVG → NRT (48h Shanghai stopover)',
            status: 'CONFIRMED',
          }),
        ],
        initiallyPresentedDocumentIds: ['passport', 'jp-visa', 'jp-ticket'],
        clues: [
          'I’m flying onward to a third country—Tokyo—with a valid Japanese visa, and staying only 48 hours in Shanghai under the 240-hour transit rule.',
        ],
        questions: [
          {
            id: 'ask-cn-visa',
            label: 'Ask whether the passenger holds a Chinese visa',
            response:
              'No Chinese visa—my Indonesian colleague used the 240-hour transit stopover in Shanghai last month so I assumed I could too.',
            revealsDocumentIds: [],
            justified: true,
            kind: 'PASSENGER',
          },
        ],
        expectedDecision: 'DENY',
        requiredDocumentIds: ['passport', 'jp-visa', 'jp-ticket'],
        requiredQuestionIds: ['ask-cn-visa'],
        rationale:
          'Even with a confirmed onward flight to a third country (Japan), India is not among the 57 nationalities eligible for China’s 240-hour visa-free transit, and a 48-hour landside stopover exceeds 24-hour direct transit. A Chinese visa is required.',
        ruleIds: ['wc-cn-twov-240'],
      };
    },
    'IN',
  );

  // 16. ESCALATE (HARD): ID citizen SIN -> PVG (48h) -> HKG with WAITLISTED onward ticket PNR
  add(
    16,
    (id, name) => {
      const pp = syntheticNumber('ID', id);
      return {
        archetype: 'China 240h Visa-Free Transit',
        distinctionKey: 'id-twov-waitlisted-onward-pnr',
        decisiveDistinction:
          'Indonesian national is eligible for China 240h TWOV to Hong Kong, but onward PVG → HKG PNR shows WAITLISTED and confirmation times out',
        difficulty: 'HARD',
        itinerary: [
          airLeg('SIN', 'PVG', 'CN', 'LANDSIDE', { scheduledDeparture: dep }),
          airLeg('PVG', 'HKG', 'HK', 'NONE', {
            scheduledDeparture: '2026-12-16T16:00:00Z',
            separateTicket: true,
          }),
        ],
        passenger: { displayName: name, nationality: 'ID' },
        assumptions: [
          'Indonesia is eligible for China’s 240-hour visa-free transit and Hong Kong SAR visa-free entry. Under fictional carrier policy, a WAITLISTED onward seat whose partner carrier verification times out must be escalated.',
        ],
        documents: [
          passportDoc({
            issuingCountry: 'ID',
            holder: name,
            validFrom: '2022-06-15',
            validUntil: '2032-06-15',
            number: pp,
          }),
          onwardTicketDoc({
            id: 'hk-ticket',
            issuingCountry: 'HK',
            holder: name,
            validFrom: '2026-12-14',
            validUntil: '2026-12-16',
            bookingReference: 'AB-HKG-WL16',
            destinationCountry: 'HK',
            category: 'Separate ticket · PVG → HKG (48h layover)',
            status: 'WAITLISTED — seat confirmation pending',
          }),
        ],
        initiallyPresentedDocumentIds: ['passport', 'hk-ticket'],
        clues: [
          'Indonesia is on China’s 240-hour transit list and I’m going onward to Hong Kong—my travel agent says the Shanghai–Hong Kong seat cleared an hour ago.',
        ],
        questions: [
          {
            id: 'check-pnr',
            label:
              'Verify PVG → HKG onward booking status with partner carrier',
            response:
              'Partner airline GDS link still displays WAITLISTED and the confirmation query timed out before cutoff.',
            revealsDocumentIds: [],
            justified: true,
            kind: 'DOCUMENT_CHECK',
          },
          {
            id: 'ask-cn-visa',
            label: 'Ask whether the passenger holds a Chinese visa as backup',
            response: 'No Chinese visa—only the 240-hour transit itinerary.',
            revealsDocumentIds: [],
            justified: true,
            kind: 'PASSENGER',
          },
        ],
        expectedDecision: 'ESCALATE',
        requiredDocumentIds: ['passport', 'hk-ticket'],
        requiredQuestionIds: ['check-pnr', 'ask-cn-visa'],
        rationale:
          'Indonesian citizens qualify for China’s 240-hour visa-free transit onward to Hong Kong SAR ONLY with a confirmed onward seat. Because the PNR still shows WAITLISTED and partner verification timed out, escalate under fictional carrier policy.',
        ruleIds: ['wc-cn-twov-240', 'wc-carrier-escalation'],
      };
    },
    'ID',
  );

  const built = specs.map(buildVerifiedCase);
  return {
    cases: built.map((b) => b.passengerCase),
    coverage: built.map((b) => b.coverage),
  };
}

function buildPaperTrapsCases(ids: PassengerIdentityRegistry): {
  cases: PassengerCase[];
  coverage: CoverageCell[];
} {
  const themeId = '013-paper-traps-and-dual-citizenship';
  const dep = '2026-12-14T18:45:00Z';
  const specs: ParametricCaseInput[] = [];

  const add = (
    num: number,
    build: (
      id: string,
      name: string,
    ) => Omit<
      ParametricCaseInput,
      'id' | 'themeId' | 'ruleSnapshotId' | 'travelDate' | 'reviewDate'
    >,
    nationality: string,
  ) => {
    const id = `doc-${String(num).padStart(3, '0')}`;
    const name = ids.allocate(`${themeId}:${id}`, nationality);
    specs.push({
      id,
      themeId,
      ruleSnapshotId: WEIRD_CASES_SNAPSHOT_ID,
      travelDate: WEIRD_CASES_DATE,
      reviewDate: WEIRD_CASES_DATE,
      ...build(id, name),
    });
  };

  // 1. CHECK_IN (EASY): Dual US+GB citizen flying YYZ -> JFK produces valid US passport when asked
  add(
    1,
    (id, name) => {
      const gbPp = syntheticNumber('GB', id, '01');
      const usPp = syntheticNumber('US', id, '02');
      return {
        archetype: 'Dual-Citizen Home-Passport Rules',
        distinctionKey: 'dual-us-gb-presents-us-passport',
        decisiveDistinction:
          'Dual U.S.–British citizen initially hands over UK passport, then produces valid U.S. passport satisfying INA §215(b)',
        difficulty: 'EASY',
        itinerary: [
          airLeg('YYZ', 'JFK', 'US', 'NONE', { scheduledDeparture: dep }),
        ],
        passenger: {
          displayName: name,
          nationality: 'GB',
          additionalNationalities: ['US'],
        },
        assumptions: [
          'Passenger holds both British and U.S. citizenship; routine security checks are satisfied.',
        ],
        documents: [
          passportDoc({
            id: 'gb-passport',
            issuingCountry: 'GB',
            holder: name,
            validFrom: '2022-03-01',
            validUntil: '2032-03-01',
            number: gbPp,
          }),
          passportDoc({
            id: 'us-passport',
            issuingCountry: 'US',
            holder: name,
            validFrom: '2021-08-15',
            validUntil: '2031-08-15',
            number: usPp,
          }),
        ],
        initiallyPresentedDocumentIds: ['gb-passport'],
        clues: [
          'Sorry, I handed you my British booklet first out of habit—I’m a dual U.S. citizen flying down to New York.',
        ],
        questions: [
          {
            id: 'ask-us-passport',
            label: 'Ask to inspect the passenger’s valid U.S. passport',
            response:
              'Here is my valid U.S. passport right in my jacket pocket.',
            revealsDocumentIds: ['us-passport'],
            justified: true,
            kind: 'PASSENGER',
          },
        ],
        expectedDecision: 'CHECK_IN',
        requiredDocumentIds: ['us-passport'],
        requiredQuestionIds: ['ask-us-passport'],
        rationale:
          'Dual U.S. citizens must enter the United States bearing a valid U.S. passport under INA §215(b). Once the valid U.S. passport is presented and inspected, check-in is approved.',
        ruleIds: ['wc-us-dual-citizen'],
      };
    },
    'GB',
  );

  // 2. DENY (MEDIUM): Dual US+CA citizen flying YYZ -> JFK carrying only Canadian passport
  add(
    2,
    (id, name) => {
      const caPp = syntheticNumber('CA', id);
      return {
        archetype: 'Dual-Citizen Home-Passport Rules',
        distinctionKey: 'dual-us-ca-only-canadian-passport',
        decisiveDistinction:
          'Dual U.S.–Canadian citizen attempting YYZ → JFK on Canadian passport alone violates INA §215(b)',
        difficulty: 'MEDIUM',
        itinerary: [
          airLeg('YYZ', 'JFK', 'US', 'NONE', { scheduledDeparture: dep }),
        ],
        passenger: {
          displayName: name,
          nationality: 'CA',
          additionalNationalities: ['US'],
        },
        assumptions: [
          'Passenger is a dual U.S.–Canadian citizen who left their U.S. passport at home.',
        ],
        documents: [
          passportDoc({
            issuingCountry: 'CA',
            holder: name,
            validFrom: '2023-05-01',
            validUntil: '2033-05-01',
            number: caPp,
          }),
        ],
        initiallyPresentedDocumentIds: ['passport'],
        clues: [
          'My U.S. passport is at home in Ottawa, so I brought my Canadian passport instead—Canadians don’t even need an ESTA to fly to JFK!',
        ],
        questions: [
          {
            id: 'ask-us-passport',
            label:
              'Ask whether the passenger carries a valid U.S. passport or emergency U.S. passport',
            response:
              'No, I don’t have my U.S. passport with me today—only my Canadian passport.',
            revealsDocumentIds: [],
            justified: true,
            kind: 'PASSENGER',
          },
        ],
        expectedDecision: 'DENY',
        requiredDocumentIds: ['passport'],
        requiredQuestionIds: ['ask-us-passport'],
        rationale:
          'While non-U.S. Canadian citizens are ESTA-exempt, U.S. law (INA §215(b)) requires ALL U.S. citizens—including dual U.S.–Canadian nationals—to enter the United States using a valid U.S. passport.',
        ruleIds: ['wc-us-dual-citizen'],
      };
    },
    'CA',
  );

  // 3. DENY (MEDIUM): Dual GB+CA citizen flying YYZ -> LHR with Canadian passport only (no UK passport/CoE, ineligible for UK ETA)
  add(
    3,
    (id, name) => {
      const caPp = syntheticNumber('CA', id);
      return {
        archetype: 'Dual-Citizen Home-Passport Rules',
        distinctionKey: 'dual-gb-ca-no-british-passport',
        decisiveDistinction:
          'Dual British–Canadian citizen cannot obtain or fly on a UK ETA using only a Canadian passport',
        difficulty: 'MEDIUM',
        itinerary: [
          airLeg('YYZ', 'LHR', 'GB', 'NONE', { scheduledDeparture: dep }),
        ],
        passenger: {
          displayName: name,
          nationality: 'CA',
          additionalNationalities: ['GB'],
        },
        assumptions: [
          'Passenger holds dual British and Canadian citizenship (not Irish citizenship) and has no Certificate of Entitlement.',
        ],
        documents: [
          passportDoc({
            issuingCountry: 'CA',
            holder: name,
            validFrom: '2022-11-01',
            validUntil: '2032-11-01',
            number: caPp,
          }),
        ],
        initiallyPresentedDocumentIds: ['passport'],
        clues: [
          'My British passport expired last year, so I figured I’d just fly to London on my Canadian passport—the UK ETA app rejected my application when I listed British citizenship.',
        ],
        questions: [
          {
            id: 'ask-gb-doc',
            label:
              'Ask for a valid British passport, Irish passport, or Certificate of Entitlement',
            response:
              'None of those—my British passport is expired at home and I don’t hold Irish citizenship or a Certificate of Entitlement.',
            revealsDocumentIds: [],
            justified: true,
            kind: 'PASSENGER',
          },
          {
            id: 'check-uk-eta',
            label: 'Check simulated UK ETA carrier status',
            response:
              'No UK ETA on file—dual British citizens are ineligible for UK ETA.',
            revealsDocumentIds: [],
            justified: true,
            kind: 'DOCUMENT_CHECK',
          },
        ],
        expectedDecision: 'DENY',
        requiredDocumentIds: ['passport'],
        requiredQuestionIds: ['ask-gb-doc', 'check-uk-eta'],
        rationale:
          'Under GOV.UK rules, dual British citizens cannot apply for or travel on a UK ETA. Without a valid British passport, Irish passport, or Certificate of Entitlement, boarding to London must be denied.',
        ruleIds: ['wc-uk-eta-dual'],
      };
    },
    'CA',
  );

  // 4. ESCALATE (HARD): Dual GB+CA citizen flying YYZ -> LHR with valid GB passport whose surname differs from booking/CA passport
  add(
    4,
    (id, name) => {
      const caPp = syntheticNumber('CA', id, '01');
      const gbPp = syntheticNumber('GB', id, '02');
      const typoName = makeSurnameTypo(name);
      return {
        archetype: 'Dual-Citizen Home-Passport Rules',
        distinctionKey: 'dual-gb-ca-passport-name-conflict',
        decisiveDistinction:
          'Dual British–Canadian citizen holds a valid British passport, but surname spelling conflicts with ticket and liaison check times out',
        difficulty: 'HARD',
        itinerary: [
          airLeg('YYZ', 'LHR', 'GB', 'NONE', { scheduledDeparture: dep }),
        ],
        passenger: {
          displayName: name,
          nationality: 'CA',
          additionalNationalities: ['GB'],
        },
        assumptions: [
          'Under fictional carrier policy, when a dual British citizen presents a valid British passport whose surname spelling differs from the booking/APIS record and UK carrier liaison times out, escalate to a supervisor.',
        ],
        documents: [
          passportDoc({
            id: 'ca-passport',
            issuingCountry: 'CA',
            holder: name,
            validFrom: '2023-02-01',
            validUntil: '2033-02-01',
            number: caPp,
          }),
          passportDoc({
            id: 'gb-passport',
            issuingCountry: 'GB',
            holder: typoName,
            validFrom: '2021-04-01',
            validUntil: '2031-04-01',
            number: gbPp,
          }),
        ],
        initiallyPresentedDocumentIds: ['ca-passport'],
        clues: [
          'I brought both my Canadian and British passports for London, though my British passport still spells my surname slightly differently from my booking.',
        ],
        questions: [
          {
            id: 'ask-gb-passport',
            label: 'Inspect the passenger’s British passport',
            response:
              'Here is my valid British passport—it prints ' +
              typoName +
              ' instead of ' +
              name +
              '.',
            revealsDocumentIds: ['gb-passport'],
            justified: true,
            kind: 'PASSENGER',
          },
          {
            id: 'check-uk-liaison',
            label:
              'Query UK carrier liaison desk for APIS name-mismatch clearance',
            response:
              'UK carrier support desk timed out without confirming whether APIS can be updated for boarding.',
            revealsDocumentIds: [],
            justified: true,
            kind: 'DOCUMENT_CHECK',
          },
        ],
        expectedDecision: 'ESCALATE',
        requiredDocumentIds: ['ca-passport', 'gb-passport'],
        requiredQuestionIds: ['ask-gb-passport', 'check-uk-liaison'],
        rationale:
          'The passenger holds a valid British passport as required for dual British citizens, so this is not an ETA denial. However, the surname spelling conflict between the British passport and the booking remains unresolved after liaison timeout; escalate under fictional carrier policy.',
        ruleIds: ['wc-uk-eta-dual', 'wc-carrier-escalation'],
      };
    },
    'CA',
  );

  // 5. CHECK_IN (EASY): IN citizen flying YYZ -> JFK with new valid passport + valid undamaged US visa in expired same-nationality passport (VIOPP)
  add(
    5,
    (id, name) => {
      const newPp = syntheticNumber('IN', id, 'NEW');
      const oldPp = syntheticNumber('IN', id, 'OLD');
      return {
        archetype: 'VIOPP & Electronic Link Traps',
        distinctionKey: 'viopp-valid-same-nationality',
        decisiveDistinction:
          'Valid undamaged U.S. B1/B2 visa inside expired Indian passport paired with new valid Indian passport satisfies VIOPP',
        difficulty: 'EASY',
        itinerary: [
          airLeg('YYZ', 'JFK', 'US', 'NONE', { scheduledDeparture: dep }),
        ],
        passenger: { displayName: name, nationality: 'IN' },
        assumptions: [
          'Both passports are ordinary passports issued by India to the same holder with matching names; routine security checks are clear.',
        ],
        documents: [
          passportDoc({
            id: 'new-passport',
            issuingCountry: 'IN',
            holder: name,
            validFrom: '2025-07-01',
            validUntil: '2035-07-01',
            number: newPp,
          }),
          passportDoc({
            id: 'old-passport',
            issuingCountry: 'IN',
            holder: name,
            validFrom: '2015-06-01',
            validUntil: '2025-06-01',
            number: oldPp,
            status: 'Expired ordinary booklet — carries intact U.S. visa page',
          }),
          visaDoc({
            id: 'us-visa',
            issuingCountry: 'US',
            holder: name,
            validFrom: '2022-05-01',
            validUntil: '2032-05-01',
            category: 'B1/B2 Visitor Visa (intact in expired Indian passport)',
            destinationCountry: 'US',
            entriesRemaining: 99,
            linkedPassportNumber: oldPp,
            status: 'Valid & undamaged — VIOPP',
            number: syntheticNumber('US', id, 'V1'),
          }),
        ],
        initiallyPresentedDocumentIds: ['new-passport'],
        clues: [
          'My new Indian passport is completely blank—my 10-year U.S. B1/B2 visa is still intact inside my expired Indian passport.',
        ],
        questions: [
          {
            id: 'ask-old-passport',
            label:
              'Ask to inspect the expired passport containing the U.S. visa',
            response:
              'Here is my expired Indian ordinary passport with the undamaged B1/B2 visa still affixed inside.',
            revealsDocumentIds: ['old-passport', 'us-visa'],
            justified: true,
            kind: 'PASSENGER',
          },
        ],
        expectedDecision: 'CHECK_IN',
        requiredDocumentIds: ['new-passport', 'us-visa'],
        requiredQuestionIds: ['ask-old-passport'],
        rationale:
          'Under U.S. VIOPP rules, a valid, undamaged U.S. visa inside an expired passport remains valid when presented together with a new valid passport of the same nationality and passport type.',
        ruleIds: ['wc-us-viopp'],
      };
    },
    'IN',
  );

  // 6. DENY (MEDIUM): CN citizen flying YYZ -> JFK peeled/detached US visa sticker out of expired passport
  add(
    6,
    (id, name) => {
      const newPp = syntheticNumber('CN', id, 'NEW');
      const oldPp = syntheticNumber('CN', id, 'OLD');
      return {
        archetype: 'VIOPP & Electronic Link Traps',
        distinctionKey: 'viopp-detached-visa-invalid',
        decisiveDistinction:
          'U.S. B1/B2 visa foil was physically peeled/detached from the expired passport and paper-clipped into the new one',
        difficulty: 'MEDIUM',
        itinerary: [
          airLeg('YYZ', 'JFK', 'US', 'NONE', { scheduledDeparture: dep }),
        ],
        passenger: { displayName: name, nationality: 'CN' },
        assumptions: [
          'Passenger holds no other U.S. visa or U.S. residence document.',
        ],
        documents: [
          passportDoc({
            id: 'new-passport',
            issuingCountry: 'CN',
            holder: name,
            validFrom: '2025-09-01',
            validUntil: '2035-09-01',
            number: newPp,
          }),
          visaDoc({
            id: 'us-visa',
            issuingCountry: 'US',
            holder: name,
            validFrom: '2021-10-01',
            validUntil: '2031-10-01',
            category:
              'B1/B2 Visitor Visa (DETACHED / REMOVED FROM OLD BOOKLET)',
            destinationCountry: 'US',
            entriesRemaining: 99,
            linkedPassportNumber: oldPp,
            status: 'Detached foil paper-clipped into new passport — invalid',
            number: syntheticNumber('US', id, 'V1'),
          }),
        ],
        initiallyPresentedDocumentIds: ['new-passport', 'us-visa'],
        clues: [
          'I didn’t want to carry two bulky passports, so I carefully peeled my U.S. visa sticker out of my expired passport and clipped it in here.',
        ],
        questions: [
          {
            id: 'ask-other-visa',
            label: 'Ask whether the passenger holds any other intact U.S. visa',
            response:
              'No, that’s my only U.S. visa—I threw away the old expired booklet after removing the sticker.',
            revealsDocumentIds: [],
            justified: true,
            kind: 'PASSENGER',
          },
        ],
        expectedDecision: 'DENY',
        requiredDocumentIds: ['new-passport', 'us-visa'],
        requiredQuestionIds: ['ask-other-visa'],
        rationale:
          'U.S. VIOPP rules strictly prohibit removing, cutting, or peeling a visa from an expired passport. A detached visa sticker is automatically invalidated, so boarding must be denied.',
        ruleIds: ['wc-us-viopp'],
      };
    },
    'CN',
  );

  // 7. DENY (MEDIUM): FR citizen flying YYZ -> JFK renewed passport; US ESTA still linked to old passport number
  add(
    7,
    (id, name) => {
      const newPp = syntheticNumber('FR', id, 'NEW');
      const oldPp = syntheticNumber('FR', id, 'OLD');
      return {
        archetype: 'VIOPP & Electronic Link Traps',
        distinctionKey: 'esta-linked-to-old-passport',
        decisiveDistinction:
          'Approved U.S. ESTA is electronically tied to the previous cancelled French passport number and does not transfer',
        difficulty: 'MEDIUM',
        itinerary: [
          airLeg('YYZ', 'JFK', 'US', 'NONE', { scheduledDeparture: dep }),
        ],
        passenger: { displayName: name, nationality: 'FR' },
        assumptions: [
          'Passenger holds no U.S. visa and has not obtained a new ESTA for the replacement passport.',
        ],
        documents: [
          passportDoc({
            id: 'passport',
            issuingCountry: 'FR',
            holder: name,
            validFrom: '2026-12-02',
            validUntil: '2036-12-02',
            number: newPp,
          }),
          electronicAuthDoc({
            id: 'us-esta',
            issuingCountry: 'US',
            holder: name,
            validFrom: '2025-08-01',
            validUntil: '2027-08-01',
            category: 'U.S. ESTA (Visa Waiver Program)',
            destinationCountry: 'US',
            status: 'APPROVED (linked to cancelled passport ' + oldPp + ')',
            linkedPassportNumber: oldPp,
            documentCode: 'US-ESTA',
          }),
        ],
        initiallyPresentedDocumentIds: ['passport'],
        clues: [
          'I renewed my French passport last week, and my ESTA isn’t due to expire until August 2027—can’t you just look up my name?',
        ],
        questions: [
          {
            id: 'check-esta',
            label: 'Run simulated U.S. ESTA carrier status lookup',
            response:
              'No ESTA matches new passport ' +
              newPp +
              '; the 2027 approval is linked only to old passport ' +
              oldPp +
              '.',
            revealsDocumentIds: ['us-esta'],
            justified: true,
            kind: 'DOCUMENT_CHECK',
          },
          {
            id: 'ask-us-visa',
            label: 'Ask whether the passenger holds a U.S. visa',
            response: 'No U.S. visa—only that old ESTA.',
            revealsDocumentIds: [],
            justified: true,
            kind: 'PASSENGER',
          },
        ],
        expectedDecision: 'DENY',
        requiredDocumentIds: ['passport', 'us-esta'],
        requiredQuestionIds: ['check-esta', 'ask-us-visa'],
        rationale:
          'Unlike a physical U.S. visa foil under VIOPP, an electronic ESTA is bound strictly to the passport number on which it was issued. Renewing the passport requires a brand-new ESTA linked to the new passport number.',
        ruleIds: ['wc-us-vwp-epassport'],
      };
    },
    'FR',
  );

  // 8. DENY (MEDIUM): CA citizen flying YYZ -> LHR renewed passport; UK ETA still linked to previous passport number
  add(
    8,
    (id, name) => {
      const newPp = syntheticNumber('CA', id, 'NEW');
      const oldPp = syntheticNumber('CA', id, 'OLD');
      return {
        archetype: 'VIOPP & Electronic Link Traps',
        distinctionKey: 'uk-eta-linked-to-old-passport',
        decisiveDistinction:
          'Approved UK ETA is linked electronically to the passenger’s previous expired Canadian passport, not the new booklet',
        difficulty: 'MEDIUM',
        itinerary: [
          airLeg('YYZ', 'LHR', 'GB', 'NONE', { scheduledDeparture: dep }),
        ],
        passenger: { displayName: name, nationality: 'CA' },
        assumptions: [
          'Passenger is a Canadian citizen only (not British or Irish) and holds no UK visa or eVisa status.',
        ],
        documents: [
          passportDoc({
            id: 'passport',
            issuingCountry: 'CA',
            holder: name,
            validFrom: '2026-11-28',
            validUntil: '2036-11-28',
            number: newPp,
          }),
          electronicAuthDoc({
            id: 'uk-eta',
            issuingCountry: 'GB',
            holder: name,
            validFrom: '2026-02-01',
            validUntil: '2028-02-01',
            category: 'UK Electronic Travel Authorisation',
            destinationCountry: 'GB',
            status: 'APPROVED (linked to old passport ' + oldPp + ')',
            linkedPassportNumber: oldPp,
            documentCode: 'UK-ETA',
          }),
        ],
        initiallyPresentedDocumentIds: ['passport'],
        clues: [
          'My UK ETA stays valid for two years until 2028! I just swapped in a fresh Canadian passport two weeks ago.',
        ],
        questions: [
          {
            id: 'check-uk-eta',
            label: 'Run simulated UK ETA carrier status lookup',
            response:
              'No UK ETA matches passport ' +
              newPp +
              '; existing approval is bound to old passport ' +
              oldPp +
              '.',
            revealsDocumentIds: ['uk-eta'],
            justified: true,
            kind: 'DOCUMENT_CHECK',
          },
          {
            id: 'ask-uk-status',
            label:
              'Ask whether the passenger holds a UK visa, British/Irish passport, or UK immigration status',
            response: 'No—just my Canadian passport and the 2026 UK ETA.',
            revealsDocumentIds: [],
            justified: true,
            kind: 'PASSENGER',
          },
        ],
        expectedDecision: 'DENY',
        requiredDocumentIds: ['passport', 'uk-eta'],
        requiredQuestionIds: ['check-uk-eta', 'ask-uk-status'],
        rationale:
          'A UK Electronic Travel Authorisation (ETA) is linked electronically to the specific passport used in the application. Getting a new passport requires applying for a new UK ETA before boarding.',
        ruleIds: ['wc-uk-eta-dual'],
      };
    },
    'CA',
  );

  // 9. CHECK_IN (EASY): JP citizen flying YYZ -> JFK on non-biometric EMERGENCY passport WITH valid US consular visa
  add(
    9,
    (id, name) => {
      const pp = syntheticNumber('JP', id, 'EM');
      return {
        archetype: 'Emergency & Non-Biometric Passports',
        distinctionKey: 'emergency-passport-with-us-visa',
        decisiveDistinction:
          'Non-biometric Japanese emergency passport cannot use ESTA, but carries a valid U.S. consular B1/B2 visa (positive exception)',
        difficulty: 'EASY',
        itinerary: [
          airLeg('YYZ', 'JFK', 'US', 'NONE', { scheduledDeparture: dep }),
        ],
        passenger: { displayName: name, nationality: 'JP' },
        assumptions: [
          'The emergency passport is valid for travel to the United States and bears an intact U.S. consular visa issued directly inside it.',
        ],
        documents: [
          passportDoc({
            issuingCountry: 'JP',
            holder: name,
            validFrom: '2026-12-01',
            validUntil: '2027-06-01',
            number: pp,
            passportKind: 'EMERGENCY',
            biometric: false,
            category: 'Emergency travel passport (non-electronic)',
          }),
          visaDoc({
            id: 'us-visa',
            issuingCountry: 'US',
            holder: name,
            validFrom: '2026-12-05',
            validUntil: '2027-06-01',
            category: 'B1/B2 Visitor Visa (issued in emergency passport)',
            destinationCountry: 'US',
            entriesRemaining: 2,
            linkedPassportNumber: pp,
            number: syntheticNumber('US', id, 'V1'),
          }),
        ],
        initiallyPresentedDocumentIds: ['passport'],
        clues: [
          'My regular passport was stolen in Toronto, so the Japanese consulate issued this non-electronic emergency booklet—I knew ESTA wouldn’t work, so I went to the U.S. consulate too.',
        ],
        questions: [
          {
            id: 'ask-us-visa',
            label: 'Ask to inspect the U.S. visa inside the emergency passport',
            response:
              'Right here on page 4—a valid U.S. B1/B2 visa issued directly for this emergency passport.',
            revealsDocumentIds: ['us-visa'],
            justified: true,
            kind: 'PASSENGER',
          },
        ],
        expectedDecision: 'CHECK_IN',
        requiredDocumentIds: ['passport', 'us-visa'],
        requiredQuestionIds: ['ask-us-visa'],
        rationale:
          'While non-biometric emergency passports are barred from Visa Waiver Program (ESTA) travel, the passenger properly obtained a valid U.S. consular visa inside the emergency passport and may be checked in.',
        ruleIds: ['wc-us-vwp-epassport'],
      };
    },
    'JP',
  );

  // 10. DENY (MEDIUM): FR citizen flying YYZ -> JFK on non-biometric EMERGENCY passport trying to use ESTA
  add(
    10,
    (id, name) => {
      const pp = syntheticNumber('FR', id, 'EM');
      return {
        archetype: 'Emergency & Non-Biometric Passports',
        distinctionKey: 'emergency-nonbiometric-esta-fail',
        decisiveDistinction:
          'Non-biometric French emergency passport violates VWP’s mandatory biometric e-Passport rule even for emergency travel',
        difficulty: 'MEDIUM',
        itinerary: [
          airLeg('YYZ', 'JFK', 'US', 'NONE', { scheduledDeparture: dep }),
        ],
        passenger: { displayName: name, nationality: 'FR' },
        assumptions: [
          'No U.S. consular visa is held; France is a VWP country whose citizens must hold an e-Passport to use ESTA.',
        ],
        documents: [
          passportDoc({
            issuingCountry: 'FR',
            holder: name,
            validFrom: '2026-12-08',
            validUntil: '2027-12-08',
            number: pp,
            passportKind: 'EMERGENCY',
            biometric: false,
            category: 'Emergency passport (no electronic chip)',
          }),
        ],
        initiallyPresentedDocumentIds: ['passport'],
        clues: [
          'The French consulate gave me this emergency passport yesterday so I could still make my meeting in New York under the Visa Waiver Program.',
        ],
        questions: [
          {
            id: 'ask-us-visa',
            label: 'Ask whether the passenger obtained a U.S. consular visa',
            response:
              'No U.S. visa—French citizens are in the Visa Waiver Program, so I thought emergency passports worked with ESTA too.',
            revealsDocumentIds: [],
            justified: true,
            kind: 'PASSENGER',
          },
          {
            id: 'check-esta',
            label: 'Run simulated U.S. ESTA carrier status lookup',
            response:
              'Ineligible for VWP/ESTA: presented emergency passport has no biometric e-Passport chip.',
            revealsDocumentIds: [],
            justified: true,
            kind: 'DOCUMENT_CHECK',
          },
        ],
        expectedDecision: 'DENY',
        requiredDocumentIds: ['passport'],
        requiredQuestionIds: ['ask-us-visa', 'check-esta'],
        rationale:
          'Under CBP Visa Waiver Program rules, even an emergency or temporary passport MUST be a biometric e-Passport to travel under ESTA. Without a U.S. consular visa, boarding must be denied.',
        ruleIds: ['wc-us-vwp-epassport'],
      };
    },
    'FR',
  );

  // 11. ESCALATE (HARD): CL citizen flying YYZ -> ORD on TEMPORARY passport with CBP carrier override conflict
  add(
    11,
    (id, name) => {
      const pp = syntheticNumber('CL', id, 'TMP');
      return {
        archetype: 'Emergency & Non-Biometric Passports',
        distinctionKey: 'cl-temporary-passport-rclg-conflict',
        decisiveDistinction:
          'Chilean temporary biometric passport shows conflicting CBP carrier response after consulate-issued urgent travel waiver',
        difficulty: 'HARD',
        itinerary: [
          airLeg('YYZ', 'ORD', 'US', 'NONE', { scheduledDeparture: dep }),
        ],
        passenger: { displayName: name, nationality: 'CL' },
        assumptions: [
          'Under fictional carrier policy, when a passenger presents a biometric temporary passport claiming a U.S. CBP RCLG boarding-waiver confirmation that cannot be confirmed before cutoff, escalate to a supervisor.',
        ],
        documents: [
          passportDoc({
            issuingCountry: 'CL',
            holder: name,
            validFrom: '2026-12-10',
            validUntil: '2027-06-10',
            number: pp,
            passportKind: 'TEMPORARY',
            biometric: true,
            category: 'Temporary biometric passport',
          }),
          electronicAuthDoc({
            id: 'us-esta',
            issuingCountry: 'US',
            holder: name,
            validFrom: '2026-12-11',
            validUntil: '2027-06-10',
            category: 'U.S. ESTA / CBP RCLG boarding review',
            destinationCountry: 'US',
            status: 'CONFLICT — carrier system requests CBP RCLG confirmation',
            linkedPassportNumber: pp,
            documentCode: 'US-ESTA',
          }),
        ],
        initiallyPresentedDocumentIds: ['passport'],
        clues: [
          'My temporary Chilean passport does have a biometric chip and I got an ESTA on it, but the self-check kiosk told me to see an agent.',
        ],
        questions: [
          {
            id: 'check-esta',
            label: 'Run simulated U.S. ESTA carrier status lookup',
            response:
              'Carrier system returns CONFLICT — temporary passport flagged for CBP RCLG verbal clearance.',
            revealsDocumentIds: ['us-esta'],
            justified: true,
            kind: 'DOCUMENT_CHECK',
          },
          {
            id: 'call-rclg',
            label: 'Contact CBP Regional Carrier Liaison Group (RCLG)',
            response:
              'RCLG line placed the counter on extended hold with no boarding directive before cutoff.',
            revealsDocumentIds: [],
            justified: true,
            kind: 'DOCUMENT_CHECK',
          },
        ],
        expectedDecision: 'ESCALATE',
        requiredDocumentIds: ['passport', 'us-esta'],
        requiredQuestionIds: ['check-esta', 'call-rclg'],
        rationale:
          'Unlike a non-biometric booklet, this temporary passport carries an electronic chip and a matching ESTA record, yet CBP’s carrier system requires RCLG confirmation that did not resolve in time; escalate under fictional carrier policy.',
        ruleIds: ['wc-us-vwp-epassport', 'wc-carrier-escalation'],
      };
    },
    'CL',
  );

  // 12. ESCALATE (HARD): IN citizen flying YYZ -> JFK VIOPP with pre-marriage surname change & unverified foreign order
  add(
    12,
    (id, name) => {
      const newPp = syntheticNumber('IN', id, 'NEW');
      const oldPp = syntheticNumber('IN', id, 'OLD');
      const priorName = makeSurnameTypo(name);
      return {
        archetype: 'VIOPP & Electronic Link Traps',
        distinctionKey: 'viopp-name-change-unverified',
        decisiveDistinction:
          'VIOPP expired passport & U.S. visa show pre-marriage surname differing from new passport, and foreign certificate verification times out',
        difficulty: 'HARD',
        itinerary: [
          airLeg('YYZ', 'JFK', 'US', 'NONE', { scheduledDeparture: dep }),
        ],
        passenger: { displayName: name, nationality: 'IN' },
        assumptions: [
          'Under fictional carrier policy, when a VIOPP passenger presents a valid U.S. visa in a prior legal name and the counter cannot verify the supporting name-change documentation before cutoff, escalate to a supervisor.',
        ],
        documents: [
          passportDoc({
            id: 'new-passport',
            issuingCountry: 'IN',
            holder: name,
            validFrom: '2025-10-01',
            validUntil: '2035-10-01',
            number: newPp,
          }),
          passportDoc({
            id: 'old-passport',
            issuingCountry: 'IN',
            holder: priorName,
            validFrom: '2015-09-01',
            validUntil: '2025-09-01',
            number: oldPp,
            status: 'Expired ordinary passport — prior legal surname',
          }),
          visaDoc({
            id: 'us-visa',
            issuingCountry: 'US',
            holder: priorName,
            validFrom: '2022-02-01',
            validUntil: '2032-02-01',
            category: 'B1/B2 Visitor Visa (intact in expired passport)',
            destinationCountry: 'US',
            entriesRemaining: 99,
            linkedPassportNumber: oldPp,
            status: 'Issued under prior legal surname ' + priorName,
            number: syntheticNumber('US', id, 'V1'),
          }),
        ],
        initiallyPresentedDocumentIds: ['new-passport'],
        clues: [
          'My intact U.S. visa is inside my expired Indian passport, though I changed my surname when I renewed my passport last year.',
        ],
        questions: [
          {
            id: 'ask-old-passport',
            label:
              'Inspect the expired passport, U.S. visa, and name-change certificate',
            response:
              'Here are my old passport and intact U.S. visa under ' +
              priorName +
              ', plus a photocopy of an untranslated regional marriage certificate.',
            revealsDocumentIds: ['old-passport', 'us-visa'],
            justified: true,
            kind: 'PASSENGER',
          },
          {
            id: 'check-cbp-liaison',
            label:
              'Request carrier liaison verification for the VIOPP name-change link',
            response:
              'Carrier liaison timed out without confirming whether the uncertified translation satisfies boarding documentation.',
            revealsDocumentIds: [],
            justified: true,
            kind: 'DOCUMENT_CHECK',
          },
        ],
        expectedDecision: 'ESCALATE',
        requiredDocumentIds: ['new-passport', 'us-visa'],
        requiredQuestionIds: ['ask-old-passport', 'check-cbp-liaison'],
        rationale:
          'U.S. VIOPP allows travel with a name change only when supported by verifiable official documentation. Because only an untranslated photocopy is offered and carrier liaison timed out, escalate under fictional carrier policy.',
        ruleIds: ['wc-us-viopp', 'wc-carrier-escalation'],
      };
    },
    'IN',
  );

  // 13. CHECK_IN (EASY): CA citizen flying YYZ -> CDG (10-day trip) issued <10 years ago AND valid >3 months after exit
  add(
    13,
    (id, name) => {
      const pp = syntheticNumber('CA', id);
      return {
        archetype: 'Schengen Dual-Clock Passport Rule',
        distinctionKey: 'schengen-both-clocks-pass',
        decisiveDistinction:
          'Canadian passport issued 9 years 9 months ago and expiring 4 months after departure satisfies BOTH Schengen clocks (control)',
        difficulty: 'EASY',
        itinerary: [
          airLeg('YYZ', 'CDG', 'FR', 'NONE', { scheduledDeparture: dep }),
        ],
        passenger: { displayName: name, nationality: 'CA' },
        assumptions: [
          'Planned return from Paris is 2026-12-24 (10-day Schengen visit); Canadians are short-stay visa-exempt in Schengen.',
        ],
        documents: [
          passportDoc({
            issuingCountry: 'CA',
            holder: name,
            validFrom: '2017-03-10',
            validUntil: '2027-04-20',
            number: pp,
          }),
          onwardTicketDoc({
            id: 'ca-ticket',
            issuingCountry: 'CA',
            holder: name,
            validFrom: '2026-12-14',
            validUntil: '2026-12-24',
            bookingReference: 'AB-CDG-RET13',
            destinationCountry: 'CA',
            category: 'Confirmed return · CDG → YYZ on 2026-12-24',
            status: 'CONFIRMED',
          }),
        ],
        initiallyPresentedDocumentIds: ['passport', 'ca-ticket'],
        clues: [
          'My Canadian passport is getting close to its ten-year mark—I checked the issue date and return date myself, can you confirm it still clears Schengen?',
        ],
        questions: [
          {
            id: 'ask-stay',
            label: 'Confirm no extended Schengen stay beyond 24 December 2026',
            response:
              'Confirmed—flying home to Toronto on 24 December, just ten days in Paris.',
            revealsDocumentIds: [],
            justified: false,
            kind: 'PASSENGER',
          },
        ],
        expectedDecision: 'CHECK_IN',
        requiredDocumentIds: ['passport', 'ca-ticket'],
        requiredQuestionIds: [],
        rationale:
          'Issued 2017-03-10 (under 10 years before 2026-12-14 entry) and expiring 2027-04-20 (nearly 4 months after the 2026-12-24 Schengen exit), this passport satisfies both independent Schengen validity clocks.',
        ruleIds: ['wc-schengen-ten-year'],
      };
    },
    'CA',
  );

  // 14. DENY (MEDIUM): GB citizen flying YYZ -> AMS with pre-2018 >10-year carryover issue date (2016-10-05) despite 2027-07-05 expiry!
  add(
    14,
    (id, name) => {
      const pp = syntheticNumber('GB', id);
      return {
        archetype: 'Schengen Dual-Clock Passport Rule',
        distinctionKey: 'gb-carryover-over-10-years',
        decisiveDistinction:
          'Pre-2018 British carryover passport issued 2016-10-05 (>10 years before 2026-12-14) fails Schengen clock despite 2027-07-05 expiry',
        difficulty: 'MEDIUM',
        itinerary: [
          airLeg('YYZ', 'AMS', 'NL', 'NONE', { scheduledDeparture: dep }),
        ],
        passenger: { displayName: name, nationality: 'GB' },
        assumptions: [
          'Passenger is a non-EU/Schengen visitor with no EU/Schengen residence permit or Withdrawal Agreement status; planned return is 2026-12-21.',
        ],
        documents: [
          passportDoc({
            issuingCountry: 'GB',
            holder: name,
            validFrom: '2016-10-05',
            validUntil: '2027-07-05',
            number: pp,
          }),
          onwardTicketDoc({
            id: 'ca-ticket',
            issuingCountry: 'CA',
            holder: name,
            validFrom: '2026-12-14',
            validUntil: '2026-12-21',
            bookingReference: 'AB-AMS-RET14',
            destinationCountry: 'CA',
            category: 'Confirmed return · AMS → YYZ on 2026-12-21',
            status: 'CONFIRMED',
          }),
        ],
        initiallyPresentedDocumentIds: ['passport', 'ca-ticket'],
        clues: [
          'My British passport has over six months left until July 2027—they carried over nine unused months when I renewed it back in 2016.',
        ],
        questions: [
          {
            id: 'ask-eu-res',
            label:
              'Ask whether the passenger holds an EU passport or Schengen residence card',
            response:
              'No EU passport and no Schengen residence permit—just visiting Amsterdam for a week on my British passport.',
            revealsDocumentIds: [],
            justified: true,
            kind: 'PASSENGER',
          },
        ],
        expectedDecision: 'DENY',
        requiredDocumentIds: ['passport', 'ca-ticket'],
        requiredQuestionIds: ['ask-eu-res'],
        rationale:
          'Schengen requires non-EU visitor passports to be issued LESS than 10 years before the date of entry. Although valid until July 2027 due to pre-2018 carryover months, this passport was issued on 2016-10-05—over 10 years before 2026-12-14—and fails Schengen entry.',
        ruleIds: ['wc-schengen-ten-year'],
      };
    },
    'GB',
  );

  // 15. DENY (MEDIUM): US citizen flying YYZ -> CPH issued <10 years ago, but expires <3 months after planned 2026-12-24 Schengen exit
  add(
    15,
    (id, name) => {
      const pp = syntheticNumber('US', id);
      return {
        archetype: 'Schengen Dual-Clock Passport Rule',
        distinctionKey: 'us-under-3-months-post-exit',
        decisiveDistinction:
          'U.S. passport issued <10 years ago fails Schengen’s 3-month post-departure validity clock (expires 2027-02-20 vs 2026-12-24 exit)',
        difficulty: 'MEDIUM',
        itinerary: [
          airLeg('YYZ', 'CPH', 'DK', 'NONE', { scheduledDeparture: dep }),
        ],
        passenger: { displayName: name, nationality: 'US' },
        assumptions: [
          'Passenger is a short-stay visitor returning 2026-12-24 with no EU/Schengen passport or residence permit.',
        ],
        documents: [
          passportDoc({
            issuingCountry: 'US',
            holder: name,
            validFrom: '2017-02-21',
            validUntil: '2027-02-20',
            number: pp,
          }),
          onwardTicketDoc({
            id: 'us-ticket',
            issuingCountry: 'US',
            holder: name,
            validFrom: '2026-12-14',
            validUntil: '2026-12-24',
            bookingReference: 'AB-CPH-RET15',
            destinationCountry: 'US',
            category: 'Confirmed return · CPH → YYZ on 2026-12-24',
            status: 'CONFIRMED',
          }),
        ],
        initiallyPresentedDocumentIds: ['passport', 'us-ticket'],
        clues: [
          'My U.S. passport isn’t ten years old yet and doesn’t expire until late February—I’m only staying in Copenhagen until Christmas Eve!',
        ],
        questions: [
          {
            id: 'ask-other-pp',
            label:
              'Ask whether the passenger holds another valid passport or Schengen residence card',
            response:
              'No other passport or European residence permit—just this U.S. passport.',
            revealsDocumentIds: [],
            justified: true,
            kind: 'PASSENGER',
          },
        ],
        expectedDecision: 'DENY',
        requiredDocumentIds: ['passport', 'us-ticket'],
        requiredQuestionIds: ['ask-other-pp'],
        rationale:
          'Even though the passport passes the 10-year issue-date rule, Schengen independently requires at least 3 months of validity AFTER planned departure (through at least 2027-03-24 for a 2026-12-24 exit). Expiring 2027-02-20 fails.',
        ruleIds: ['wc-schengen-ten-year'],
      };
    },
    'US',
  );

  // 16. ESCALATE (HARD): US citizen flying YYZ -> LHR with UK-ETA status stuck PENDING after carrier retry
  add(
    16,
    (id, name) => {
      const pp = syntheticNumber('US', id);
      return {
        archetype: 'VIOPP & Electronic Link Traps',
        distinctionKey: 'uk-eta-pending-carrier-review',
        decisiveDistinction:
          'U.S. visitor’s UK ETA carrier lookup returns PENDING manual review rather than approved or refused before cutoff',
        difficulty: 'HARD',
        itinerary: [
          airLeg('YYZ', 'LHR', 'GB', 'NONE', { scheduledDeparture: dep }),
        ],
        passenger: { displayName: name, nationality: 'US' },
        assumptions: [
          'Passenger is a U.S. citizen only. Under fictional carrier policy, a PENDING UK ETA response that does not finalize on retry must be escalated to a supervisor.',
        ],
        documents: [
          passportDoc({
            issuingCountry: 'US',
            holder: name,
            validFrom: '2022-04-12',
            validUntil: '2032-04-12',
            number: pp,
          }),
          electronicAuthDoc({
            id: 'uk-eta',
            issuingCountry: 'GB',
            holder: name,
            validFrom: '2026-12-13',
            validUntil: '2028-12-13',
            category: 'UK Electronic Travel Authorisation',
            destinationCountry: 'GB',
            status: 'PENDING — UKVI carrier support review',
            linkedPassportNumber: pp,
            documentCode: 'UK-ETA',
          }),
        ],
        initiallyPresentedDocumentIds: ['passport'],
        clues: [
          'I applied for my UK ETA yesterday morning on the app—it gave me a reference number linked to this passport, though no final email arrived yet.',
        ],
        questions: [
          {
            id: 'check-uk-eta',
            label: 'Run simulated UK ETA carrier status lookup',
            response:
              'Carrier system returns PENDING — UKVI carrier support review for passport ' +
              pp +
              '.',
            revealsDocumentIds: ['uk-eta'],
            justified: true,
            kind: 'DOCUMENT_CHECK',
          },
          {
            id: 'call-ukvi',
            label: 'Contact UK carrier support hub for boarding directive',
            response:
              'UK carrier support hub did not return a clear board/no-board instruction before counter close.',
            revealsDocumentIds: [],
            justified: true,
            kind: 'DOCUMENT_CHECK',
          },
          {
            id: 'ask-uk-visa',
            label: 'Ask whether the passenger holds a UK visa or eVisa status',
            response: 'No UK visa or residence status—only the pending ETA.',
            revealsDocumentIds: [],
            justified: true,
            kind: 'PASSENGER',
          },
        ],
        expectedDecision: 'ESCALATE',
        requiredDocumentIds: ['passport', 'uk-eta'],
        requiredQuestionIds: ['check-uk-eta', 'call-ukvi', 'ask-uk-visa'],
        rationale:
          'A U.S. visitor needs an approved UK ETA linked to their passport, but the simulated status is PENDING rather than refused and UKVI carrier support did not respond before cutoff; escalate under fictional carrier policy.',
        ruleIds: ['wc-uk-eta-dual', 'wc-carrier-escalation'],
      };
    },
    'US',
  );

  const built = specs.map(buildVerifiedCase);
  return {
    cases: built.map((b) => b.passengerCase),
    coverage: built.map((b) => b.coverage),
  };
}

function buildSplitBordersCases(ids: PassengerIdentityRegistry): {
  cases: PassengerCase[];
  coverage: CoverageCell[];
} {
  const themeId = '014-split-borders-and-enclaves';
  const dep = '2026-12-14T10:15:00Z';
  const specs: ParametricCaseInput[] = [];

  const add = (
    num: number,
    build: (
      id: string,
      name: string,
    ) => Omit<
      ParametricCaseInput,
      'id' | 'themeId' | 'ruleSnapshotId' | 'travelDate' | 'reviewDate'
    >,
    nationality: string,
  ) => {
    const id = `brd-${String(num).padStart(3, '0')}`;
    const name = ids.allocate(`${themeId}:${id}`, nationality);
    specs.push({
      id,
      themeId,
      ruleSnapshotId: WEIRD_CASES_SNAPSHOT_ID,
      travelDate: WEIRD_CASES_DATE,
      reviewDate: WEIRD_CASES_DATE,
      ...build(id, name),
    });
  };

  // 1. CHECK_IN (EASY): IN citizen LGW -> DUB with GB:UK-BIVS endorsed visa & confirmed first UK entry
  add(
    1,
    (id, name) => {
      const pp = syntheticNumber('IN', id);
      return {
        archetype: 'UK–Ireland CTA & BIVS',
        distinctionKey: 'in-bivs-endorsed-first-uk-entry',
        decisiveDistinction:
          'Indian national holds UK visitor visa endorsed BIVS and already made first CTA entry in the UK (positive exception)',
        difficulty: 'EASY',
        itinerary: [
          airLeg('LGW', 'DUB', 'IE', 'NONE', { scheduledDeparture: dep }),
        ],
        passenger: { displayName: name, nationality: 'IN' },
        assumptions: [
          'Passenger is visiting Ireland for 4 days within the remaining leave period of their UK visit.',
        ],
        documents: [
          passportDoc({
            issuingCountry: 'IN',
            holder: name,
            validFrom: '2022-02-01',
            validUntil: '2032-02-01',
            number: pp,
          }),
          visaDoc({
            id: 'uk-bivs',
            issuingCountry: 'GB',
            holder: name,
            validFrom: '2026-10-01',
            validUntil: '2027-04-01',
            category: 'UK Standard Visitor Visa — Endorsed BIVS',
            destinationCountry: 'GB',
            entriesRemaining: 99,
            documentCode: 'UK-BIVS',
            status: 'Endorsement: BIVS · UK entry stamp confirmed 2026-12-10',
            number: syntheticNumber('GB', id, 'BIVS'),
          }),
        ],
        initiallyPresentedDocumentIds: ['passport'],
        clues: [
          'I flew into London from Mumbai four days ago and now I’m hopping over to Dublin for a conference—my UK visa carries the BIVS mark.',
        ],
        questions: [
          {
            id: 'ask-bivs',
            label:
              'Inspect the UK visa for the BIVS endorsement and prior UK entry stamp',
            response:
              'Right here—endorsed BIVS, and UK Border Force stamped my arrival into London on 10 December.',
            revealsDocumentIds: ['uk-bivs'],
            justified: true,
            kind: 'PASSENGER',
          },
        ],
        expectedDecision: 'CHECK_IN',
        requiredDocumentIds: ['passport', 'uk-bivs'],
        requiredQuestionIds: ['ask-bivs'],
        rationale:
          'Under the British-Irish Visa Scheme (BIVS), Indian nationals holding a UK short-stay visa explicitly endorsed "BIVS" may travel onward to Ireland after making their first entry into the UK.',
        ruleIds: ['wc-ie-cta-bivs'],
      };
    },
    'IN',
  );

  // 2. DENY (MEDIUM): IN citizen LGW -> DUB with standard UK Visitor Visa WITHOUT BIVS endorsement
  add(
    2,
    (id, name) => {
      const pp = syntheticNumber('IN', id);
      return {
        archetype: 'UK–Ireland CTA & BIVS',
        distinctionKey: 'in-uk-visa-no-bivs',
        decisiveDistinction:
          'Standard UK Visitor Visa lacking the BIVS endorsement does NOT authorize travel into Ireland (DUB)',
        difficulty: 'MEDIUM',
        itinerary: [
          airLeg('LGW', 'DUB', 'IE', 'NONE', { scheduledDeparture: dep }),
        ],
        passenger: { displayName: name, nationality: 'IN' },
        assumptions: [
          'Passenger holds no Irish visa and no UK Short Stay Visa Waiver eligibility beyond checking the visa presented.',
        ],
        documents: [
          passportDoc({
            issuingCountry: 'IN',
            holder: name,
            validFrom: '2021-05-01',
            validUntil: '2031-05-01',
            number: pp,
          }),
          visaDoc({
            id: 'uk-visa',
            issuingCountry: 'GB',
            holder: name,
            validFrom: '2026-08-01',
            validUntil: '2027-02-01',
            category: 'UK Standard Visitor Visa (NO BIVS endorsement)',
            destinationCountry: 'GB',
            entriesRemaining: 99,
            status: 'Standard UK visit only — not endorsed BIVS',
            number: syntheticNumber('GB', id, 'V1'),
          }),
        ],
        initiallyPresentedDocumentIds: ['passport', 'uk-visa'],
        clues: [
          'London to Dublin is practically a domestic flight inside the Common Travel Area, and my UK visitor visa is multiple-entry!',
        ],
        questions: [
          {
            id: 'ask-ie-visa',
            label:
              'Ask whether the passenger holds an Irish visa or a BIVS-endorsed visa',
            response:
              'No separate Irish visa—I applied in Singapore so my UK visa doesn’t carry a BIVS endorsement.',
            revealsDocumentIds: [],
            justified: true,
            kind: 'PASSENGER',
          },
        ],
        expectedDecision: 'DENY',
        requiredDocumentIds: ['passport', 'uk-visa'],
        requiredQuestionIds: ['ask-ie-visa'],
        rationale:
          'The Common Travel Area does not merge UK and Irish visa permissions for visa-required nationals. Without an Irish visa or an explicit BIVS endorsement, a standard UK visitor visa cannot be used to board to Dublin.',
        ruleIds: ['wc-ie-cta-bivs'],
      };
    },
    'IN',
  );

  // 3. DENY (MEDIUM): TH citizen LGW -> DUB with UK visitor visa + French Schengen C visa (non-BIVS nationality, IE outside Schengen)
  add(
    3,
    (id, name) => {
      const pp = syntheticNumber('TH', id);
      return {
        archetype: 'UK–Ireland CTA & BIVS',
        distinctionKey: 'th-uk-and-schengen-not-ireland',
        decisiveDistinction:
          'Thai national holds both UK visitor visa and French Schengen visa, neither of which covers non-Schengen Ireland (Thailand excluded from BIVS)',
        difficulty: 'MEDIUM',
        itinerary: [
          airLeg('LGW', 'DUB', 'IE', 'NONE', { scheduledDeparture: dep }),
        ],
        passenger: { displayName: name, nationality: 'TH' },
        assumptions: [
          'Thailand is not part of the British-Irish Visa Scheme (limited to India and China) and Ireland is outside the Schengen Area.',
        ],
        documents: [
          passportDoc({
            issuingCountry: 'TH',
            holder: name,
            validFrom: '2022-07-01',
            validUntil: '2032-07-01',
            number: pp,
          }),
          visaDoc({
            id: 'uk-visa',
            issuingCountry: 'GB',
            holder: name,
            validFrom: '2026-09-01',
            validUntil: '2027-03-01',
            category: 'UK Standard Visitor Visa',
            destinationCountry: 'GB',
            entriesRemaining: 99,
            number: syntheticNumber('GB', id, 'V1'),
          }),
          visaDoc({
            id: 'fr-visa',
            issuingCountry: 'FR',
            holder: name,
            validFrom: '2026-10-01',
            validUntil: '2027-04-01',
            category: 'Schengen Short-Stay Visa (Type C)',
            destinationCountry: 'FR',
            entriesRemaining: 99,
            number: syntheticNumber('FR', id, 'V2'),
          }),
        ],
        initiallyPresentedDocumentIds: ['passport', 'uk-visa', 'fr-visa'],
        clues: [
          'Between my valid UK visa and my multiple-entry EU Schengen visa, surely one of them gets me into Dublin for two days!',
        ],
        questions: [
          {
            id: 'ask-ie-visa',
            label:
              'Ask whether the passenger holds an Irish visa or Irish residence permission',
            response:
              'No Irish visa—I thought Ireland being in the EU meant my French Schengen visa would cover it.',
            revealsDocumentIds: [],
            justified: true,
            kind: 'PASSENGER',
          },
        ],
        expectedDecision: 'DENY',
        requiredDocumentIds: ['passport', 'uk-visa', 'fr-visa'],
        requiredQuestionIds: ['ask-ie-visa'],
        rationale:
          'Ireland is an EU member outside the Schengen Area, so Schengen visas are invalid for Dublin; and BIVS applies only to eligible Indian and Chinese nationals. Without an Irish visa, boarding must be denied.',
        ruleIds: ['wc-ie-cta-bivs'],
      };
    },
    'TH',
  );

  // 4. ESCALATE (HARD): CN citizen LGW -> DUB with GB:UK-BIVS visa whose first UK entry stamp is smudged/unverified
  add(
    4,
    (id, name) => {
      const pp = syntheticNumber('CN', id);
      return {
        archetype: 'UK–Ireland CTA & BIVS',
        distinctionKey: 'cn-bivs-unverified-first-uk-entry',
        decisiveDistinction:
          'Chinese national presents UK BIVS visa, but UK arrival entry stamp is smudged/unreadable and carrier CTA verification times out',
        difficulty: 'HARD',
        itinerary: [
          airLeg('LGW', 'DUB', 'IE', 'NONE', { scheduledDeparture: dep }),
        ],
        passenger: { displayName: name, nationality: 'CN' },
        assumptions: [
          'BIVS requires verifiable first entry into the issuing state (the UK). Under fictional carrier policy, when a UK-BIVS holder’s UK entry stamp is unreadable and carrier verification times out, escalate to a supervisor.',
        ],
        documents: [
          passportDoc({
            issuingCountry: 'CN',
            holder: name,
            validFrom: '2022-01-10',
            validUntil: '2032-01-10',
            number: pp,
          }),
          visaDoc({
            id: 'uk-bivs',
            issuingCountry: 'GB',
            holder: name,
            validFrom: '2026-11-01',
            validUntil: '2027-05-01',
            category: 'UK Standard Visitor Visa — Endorsed BIVS',
            destinationCountry: 'GB',
            entriesRemaining: 99,
            documentCode: 'UK-BIVS',
            status: 'Endorsement: BIVS · UK entry stamp smudged / unreadable',
            number: syntheticNumber('GB', id, 'BIVS'),
          }),
        ],
        initiallyPresentedDocumentIds: ['passport', 'uk-bivs'],
        clues: [
          'I have a UK BIVS visa and arrived in London three days ago, though rain smudged the Border Force ink stamp on the opposite page.',
        ],
        questions: [
          {
            id: 'check-uk-entry',
            label:
              'Verify prior UK entry clearance via carrier immigration liaison',
            response:
              'Liaison desk timed out without confirming electronic UK arrival clearance for the BIVS first-entry check.',
            revealsDocumentIds: [],
            justified: true,
            kind: 'DOCUMENT_CHECK',
          },
          {
            id: 'ask-ie-visa',
            label: 'Ask whether the passenger holds a separate Irish visa',
            response:
              'No separate Irish visa—relying on the UK BIVS endorsement.',
            revealsDocumentIds: [],
            justified: true,
            kind: 'PASSENGER',
          },
        ],
        expectedDecision: 'ESCALATE',
        requiredDocumentIds: ['passport', 'uk-bivs'],
        requiredQuestionIds: ['check-uk-entry', 'ask-ie-visa'],
        rationale:
          'BIVS strictly requires confirmed first entry into the issuing country (the UK) before onward travel to Ireland. Because the UK stamp is unreadable and carrier verification timed out, escalate under fictional carrier policy.',
        ruleIds: ['wc-ie-cta-bivs', 'wc-carrier-escalation'],
      };
    },
    'CN',
  );

  // 5. CHECK_IN (EASY): IN citizen LGW -> GIB -> [GROUND] AGP with valid French multi-entry Schengen C visa (July 2026 Gibraltar alignment!)
  add(
    5,
    (id, name) => {
      const pp = syntheticNumber('IN', id);
      return {
        archetype: 'Gibraltar 2026 Schengen Alignment',
        distinctionKey: 'in-schengen-clears-gib-and-spain',
        decisiveDistinction:
          'Under the July 15, 2026 Gibraltar–Schengen alignment, a valid multi-entry French Schengen visa clears BOTH Gibraltar and Spain',
        difficulty: 'EASY',
        itinerary: [
          airLeg('LGW', 'GIB', 'GI', 'LANDSIDE', { scheduledDeparture: dep }),
          groundLeg('GIB', 'AGP', 'ES', 'NONE', true),
        ],
        passenger: { displayName: name, nationality: 'IN' },
        assumptions: [
          'Gibraltar aligned short-stay visa rules with the Schengen Area effective 15 July 2026.',
        ],
        documents: [
          passportDoc({
            issuingCountry: 'IN',
            holder: name,
            validFrom: '2022-06-01',
            validUntil: '2032-06-01',
            number: pp,
          }),
          visaDoc({
            id: 'fr-visa',
            issuingCountry: 'FR',
            holder: name,
            validFrom: '2026-10-01',
            validUntil: '2027-04-01',
            category: 'Schengen Short-Stay Visa (Type C)',
            destinationCountry: 'FR',
            entriesRemaining: 99,
            number: syntheticNumber('FR', id, 'V1'),
          }),
        ],
        initiallyPresentedDocumentIds: ['passport'],
        clues: [
          'I’m flying into Gibraltar and then walking across the runway border into Spain for Málaga—I got a valid Schengen visa for the trip.',
        ],
        questions: [
          {
            id: 'ask-schengen',
            label: 'Ask to inspect the Schengen visa',
            response:
              'Here is my valid multiple-entry French Schengen short-stay visa.',
            revealsDocumentIds: ['fr-visa'],
            justified: true,
            kind: 'PASSENGER',
          },
        ],
        expectedDecision: 'CHECK_IN',
        requiredDocumentIds: ['passport', 'fr-visa'],
        requiredQuestionIds: ['ask-schengen'],
        rationale:
          'Following the 15 July 2026 UK–EU Gibraltar Agreement, Gibraltar recognizes valid Schengen short-stay visas for entry—so the multiple-entry French Schengen visa covers both landing in Gibraltar (GIB) and crossing by road to Spain (AGP).',
        ruleIds: ['wc-gi-schengen-2026'],
      };
    },
    'IN',
  );

  // 6. DENY (MEDIUM): IN citizen LGW -> GIB presenting UK multiple-entry visitor visa (abolished July 15, 2026!)
  add(
    6,
    (id, name) => {
      const pp = syntheticNumber('IN', id);
      return {
        archetype: 'Gibraltar 2026 Schengen Alignment',
        distinctionKey: 'in-uk-visa-abolished-for-gibraltar',
        decisiveDistinction:
          'UK multiple-entry visitor visa no longer exempts Gibraltar entry after the July 15, 2026 Schengen alignment',
        difficulty: 'MEDIUM',
        itinerary: [
          airLeg('LGW', 'GIB', 'GI', 'NONE', { scheduledDeparture: dep }),
        ],
        passenger: { displayName: name, nationality: 'IN' },
        assumptions: [
          'Passenger holds no Schengen visa and no EU/Schengen residence card.',
        ],
        documents: [
          passportDoc({
            issuingCountry: 'IN',
            holder: name,
            validFrom: '2021-12-01',
            validUntil: '2031-12-01',
            number: pp,
          }),
          visaDoc({
            id: 'uk-visa',
            issuingCountry: 'GB',
            holder: name,
            validFrom: '2026-06-01',
            validUntil: '2028-06-01',
            category: 'UK Multiple-Entry Visitor Visa (2-year)',
            destinationCountry: 'GB',
            entriesRemaining: 99,
            number: syntheticNumber('GB', id, 'V1'),
          }),
        ],
        initiallyPresentedDocumentIds: ['passport', 'uk-visa'],
        clues: [
          'Gibraltar is a British Overseas Territory and I have a two-year multiple-entry UK visitor visa—I visited Gibraltar on a UK visa back in 2024!',
        ],
        questions: [
          {
            id: 'ask-schengen',
            label:
              'Ask whether the passenger holds a Schengen visa or Schengen residence permit',
            response:
              'No Schengen visa—I’m not even crossing into Spain, just staying on the Rock on my UK visa.',
            revealsDocumentIds: [],
            justified: true,
            kind: 'PASSENGER',
          },
        ],
        expectedDecision: 'DENY',
        requiredDocumentIds: ['passport', 'uk-visa'],
        requiredQuestionIds: ['ask-schengen'],
        rationale:
          'Effective 15 July 2026, Gibraltar aligned its short-stay visa rules with Schengen and abolished exemptions linked to UK visas. Without a Schengen visa or Schengen residence permit, boarding to Gibraltar must be denied.',
        ruleIds: ['wc-gi-schengen-2026'],
      };
    },
    'IN',
  );

  // 7. DENY (MEDIUM): CN citizen LGW -> GIB -> [GROUND] AGP presenting UK eVisa immigration status record only
  add(
    7,
    (id, name) => {
      const pp = syntheticNumber('CN', id);
      return {
        archetype: 'Gibraltar 2026 Schengen Alignment',
        distinctionKey: 'cn-uk-evisa-status-not-gibraltar',
        decisiveDistinction:
          'UK eVisa residence status record no longer exempts Gibraltar or Spain after July 15, 2026 Schengen alignment',
        difficulty: 'MEDIUM',
        itinerary: [
          airLeg('LGW', 'GIB', 'GI', 'LANDSIDE', { scheduledDeparture: dep }),
          groundLeg('GIB', 'AGP', 'ES', 'NONE', true),
        ],
        passenger: { displayName: name, nationality: 'CN' },
        assumptions: [
          'Passenger lives in the UK on a UK eVisa but holds no Schengen visa or EU/Schengen residence permit.',
        ],
        documents: [
          passportDoc({
            issuingCountry: 'CN',
            holder: name,
            validFrom: '2022-08-01',
            validUntil: '2032-08-01',
            number: pp,
          }),
          residencePermitDoc({
            id: 'uk-evisa',
            issuingCountry: 'GB',
            holder: name,
            validFrom: '2024-09-01',
            validUntil: '2029-09-01',
            status: 'UK Skilled Worker — eVisa status active',
            destinationCountry: 'GB',
            category: 'Simulated issued UK immigration status record',
            number: syntheticNumber('GB', id, 'EV'),
          }),
        ],
        initiallyPresentedDocumentIds: ['passport', 'uk-evisa'],
        clues: [
          'I live in London on a UK eVisa—my share code proves UK residence, so can I fly to Gibraltar and grab a shuttle into Málaga?',
        ],
        questions: [
          {
            id: 'ask-schengen',
            label:
              'Ask whether the passenger holds a Schengen visa or EU residence card',
            response:
              'No Schengen visa or EU residence card—just my UK eVisa status.',
            revealsDocumentIds: [],
            justified: true,
            kind: 'PASSENGER',
          },
        ],
        expectedDecision: 'DENY',
        requiredDocumentIds: ['passport', 'uk-evisa'],
        requiredQuestionIds: ['ask-schengen'],
        rationale:
          'UK residence status (BRP or UK eVisa) neither grants entry to Spain nor exempts Gibraltar after the 15 July 2026 Schengen alignment. Without a Schengen visa or EU residence permit, boarding must be denied.',
        ruleIds: ['wc-gi-schengen-2026'],
      };
    },
    'CN',
  );

  // 8. ESCALATE (HARD): TH citizen LGW -> GIB -> [GROUND] AGP with NL EU-RP surname typo + liaison timeout
  add(
    8,
    (id, name) => {
      const pp = syntheticNumber('TH', id);
      const typoName = makeSurnameTypo(name);
      return {
        archetype: 'Gibraltar 2026 Schengen Alignment',
        distinctionKey: 'th-eu-rp-surname-mismatch',
        decisiveDistinction:
          'Netherlands EU-RP qualifies for Gibraltar & Spain, but card surname spelling differs from Thai passport and liaison times out',
        difficulty: 'HARD',
        itinerary: [
          airLeg('LGW', 'GIB', 'GI', 'LANDSIDE', { scheduledDeparture: dep }),
          groundLeg('GIB', 'AGP', 'ES', 'NONE', true),
        ],
        passenger: {
          displayName: name,
          nationality: 'TH',
          residence: { country: 'NL', status: 'PERMANENT_RESIDENT' },
        },
        assumptions: [
          'A valid Schengen residence permit (EU-RP) exempts both Gibraltar and Spain. Under fictional carrier policy, an unresolved surname discrepancy on the card after liaison timeout must be escalated.',
        ],
        documents: [
          passportDoc({
            issuingCountry: 'TH',
            holder: name,
            validFrom: '2022-05-01',
            validUntil: '2032-05-01',
            number: pp,
          }),
          residencePermitDoc({
            id: 'nl-rp',
            issuingCountry: 'NL',
            holder: typoName,
            validFrom: '2024-03-01',
            validUntil: '2029-03-01',
            status: 'Permanent resident — Verblijfsvergunning',
            destinationCountry: 'NL',
            category: 'EU/Schengen uniform residence card',
            documentCode: 'EU-RP',
            number: syntheticNumber('NL', id, 'RP'),
          }),
        ],
        initiallyPresentedDocumentIds: ['passport', 'nl-rp'],
        clues: [
          'My Dutch Schengen residence card covers both Gibraltar and Málaga—the Dutch municipality transliterated the last letter of my surname differently from my Thai passport.',
        ],
        questions: [
          {
            id: 'check-liaison',
            label:
              'Contact Gibraltar/Schengen carrier liaison to verify the card surname mismatch',
            response:
              'Carrier liaison desk timed out without confirming acceptance of the mismatch between ' +
              name +
              ' and ' +
              typoName +
              '.',
            revealsDocumentIds: [],
            justified: true,
            kind: 'DOCUMENT_CHECK',
          },
          {
            id: 'ask-other-doc',
            label:
              'Ask whether the passenger carries a Schengen visa or official name-change letter',
            response:
              'No separate visa or municipal letter—only my passport and Dutch residence card.',
            revealsDocumentIds: [],
            justified: true,
            kind: 'PASSENGER',
          },
        ],
        expectedDecision: 'ESCALATE',
        requiredDocumentIds: ['passport', 'nl-rp'],
        requiredQuestionIds: ['check-liaison', 'ask-other-doc'],
        rationale:
          'A valid Netherlands EU-RP covers short entry to both Gibraltar and Spain under the 2026 Schengen alignment, but the holder-name discrepancy between passport and residence card cannot be resolved at the counter after liaison timeout; escalate under fictional carrier policy.',
        ruleIds: ['wc-gi-schengen-2026', 'wc-carrier-escalation'],
      };
    },
    'TH',
  );

  // 9. CHECK_IN (EASY): CN citizen LGW -> BCN -> [GROUND] ALV -> [GROUND] BCN with multiple-entry French Schengen visa
  add(
    9,
    (id, name) => {
      const pp = syntheticNumber('CN', id);
      return {
        archetype: 'Andorra Non-Schengen Return Trap',
        distinctionKey: 'cn-multi-entry-schengen-clears-andorra',
        decisiveDistinction:
          'Multiple-entry French Schengen C visa allows exiting Schengen at Barcelona into Andorra and re-entering Spain for return',
        difficulty: 'EASY',
        itinerary: [
          airLeg('LGW', 'BCN', 'ES', 'LANDSIDE', { scheduledDeparture: dep }),
          groundLeg('BCN', 'ALV', 'AD', 'LANDSIDE', true),
          groundLeg('ALV', 'BCN', 'ES', 'NONE', true),
        ],
        passenger: { displayName: name, nationality: 'CN' },
        assumptions: [
          'Passenger’s return flight out of BCN falls well within the visa validity window.',
        ],
        documents: [
          passportDoc({
            issuingCountry: 'CN',
            holder: name,
            validFrom: '2022-04-01',
            validUntil: '2032-04-01',
            number: pp,
          }),
          visaDoc({
            id: 'fr-visa',
            issuingCountry: 'FR',
            holder: name,
            validFrom: '2026-10-01',
            validUntil: '2027-04-01',
            category: 'Schengen Short-Stay Visa (Type C — Multiple Entry)',
            destinationCountry: 'FR',
            entriesRemaining: 99,
            number: syntheticNumber('FR', id, 'V1'),
          }),
        ],
        initiallyPresentedDocumentIds: ['passport'],
        clues: [
          'I’m flying to Barcelona, taking the coach up to Andorra for ski meetings, and coming back to Barcelona airport—I made sure to apply for a multiple-entry Schengen visa.',
        ],
        questions: [
          {
            id: 'ask-schengen',
            label: 'Inspect the Schengen visa entry count and validity',
            response:
              'Here is my valid multiple-entry French Schengen Category C visa.',
            revealsDocumentIds: ['fr-visa'],
            justified: true,
            kind: 'PASSENGER',
          },
        ],
        expectedDecision: 'CHECK_IN',
        requiredDocumentIds: ['passport', 'fr-visa'],
        requiredQuestionIds: ['ask-schengen'],
        rationale:
          'Crossing into non-Schengen Andorra exits the Schengen Area, so returning to Barcelona requires a second Schengen entry. The valid multiple-entry Schengen visa satisfies both entry and re-entry.',
        ruleIds: ['wc-ad-andorra-return'],
      };
    },
    'CN',
  );

  // 10. DENY (MEDIUM): IN citizen LGW -> BCN -> [GROUND] ALV -> [GROUND] BCN with SINGLE-ENTRY Schengen visa (entriesRemaining: 1)
  add(
    10,
    (id, name) => {
      const pp = syntheticNumber('IN', id);
      return {
        archetype: 'Andorra Non-Schengen Return Trap',
        distinctionKey: 'in-single-entry-andorra-bcn-return',
        decisiveDistinction:
          'Single-entry Schengen visa is consumed on landing in Barcelona, leaving zero entries to re-enter Spain from non-Schengen Andorra',
        difficulty: 'MEDIUM',
        itinerary: [
          airLeg('LGW', 'BCN', 'ES', 'LANDSIDE', { scheduledDeparture: dep }),
          groundLeg('BCN', 'ALV', 'AD', 'LANDSIDE', true),
          groundLeg('ALV', 'BCN', 'ES', 'NONE', true),
        ],
        passenger: { displayName: name, nationality: 'IN' },
        assumptions: [
          'Passenger holds no Schengen residence card or second visa and plans to cross into Andorra by coach.',
        ],
        documents: [
          passportDoc({
            issuingCountry: 'IN',
            holder: name,
            validFrom: '2022-09-01',
            validUntil: '2032-09-01',
            number: pp,
          }),
          visaDoc({
            id: 'fr-visa',
            issuingCountry: 'FR',
            holder: name,
            validFrom: '2026-12-01',
            validUntil: '2027-01-15',
            category: 'Schengen Short-Stay Visa (Type C — SINGLE ENTRY)',
            destinationCountry: 'FR',
            entriesRemaining: 1,
            status: 'Number of entries: 01 (Single Entry)',
            number: syntheticNumber('FR', id, 'V1'),
          }),
        ],
        initiallyPresentedDocumentIds: ['passport', 'fr-visa'],
        clues: [
          'Andorra doesn’t require its own tourist visa, right? So my single-entry Schengen visa into Barcelona covers the coach up to Andorra la Vella and back.',
        ],
        questions: [
          {
            id: 'ask-other-perm',
            label:
              'Ask whether the passenger holds a multi-entry Schengen visa or EU residence permit',
            response:
              'No—just this single-entry Schengen visa, since I thought Andorra was inside Schengen.',
            revealsDocumentIds: [],
            justified: true,
            kind: 'PASSENGER',
          },
        ],
        expectedDecision: 'DENY',
        requiredDocumentIds: ['passport', 'fr-visa'],
        requiredQuestionIds: ['ask-other-perm'],
        rationale:
          'Andorra sits outside the Schengen Area. Entering Spain at Barcelona consumes the single Schengen entry, leaving zero entries to cross back from Andorra into Spain for the return journey. A double- or multiple-entry Schengen visa is required.',
        ruleIds: ['wc-ad-andorra-return'],
      };
    },
    'IN',
  );

  // 11. DENY (MEDIUM): ID citizen LGW -> BCN -> [GROUND] ALV -> [GROUND] TLS (France exit) with SINGLE-ENTRY Norwegian Schengen visa
  add(
    11,
    (id, name) => {
      const pp = syntheticNumber('ID', id);
      return {
        archetype: 'Andorra Non-Schengen Return Trap',
        distinctionKey: 'id-single-entry-andorra-tls-france',
        decisiveDistinction:
          'Single-entry Norwegian Schengen visa cannot re-enter France (Toulouse) after crossing out of Schengen into Andorra',
        difficulty: 'MEDIUM',
        itinerary: [
          airLeg('LGW', 'BCN', 'ES', 'LANDSIDE', { scheduledDeparture: dep }),
          groundLeg('BCN', 'ALV', 'AD', 'LANDSIDE', true),
          groundLeg('ALV', 'TLS', 'FR', 'NONE', true),
        ],
        passenger: { displayName: name, nationality: 'ID' },
        assumptions: [
          'Passenger’s cross-Pyrenees itinerary enters Spain at BCN, exits Schengen into Andorra, and must re-enter Schengen at the French border toward Toulouse (TLS).',
        ],
        documents: [
          passportDoc({
            issuingCountry: 'ID',
            holder: name,
            validFrom: '2022-03-01',
            validUntil: '2032-03-01',
            number: pp,
          }),
          visaDoc({
            id: 'no-visa',
            issuingCountry: 'NO',
            holder: name,
            validFrom: '2026-12-05',
            validUntil: '2027-01-20',
            category: 'Schengen Short-Stay Visa (Type C — SINGLE ENTRY)',
            destinationCountry: 'NO',
            entriesRemaining: 1,
            status: 'Number of entries: 01 (Single Entry)',
            number: syntheticNumber('NO', id, 'V1'),
          }),
        ],
        initiallyPresentedDocumentIds: ['passport', 'no-visa'],
        clues: [
          'I’m not going back to Spain—I’m continuing north from Andorra into Toulouse, France, so it’s just one straight line through Europe!',
        ],
        questions: [
          {
            id: 'ask-other-perm',
            label:
              'Ask whether the passenger holds a multi-entry Schengen visa or EU residence card',
            response:
              'No other visa or residence card—only this single-entry Schengen sticker.',
            revealsDocumentIds: [],
            justified: true,
            kind: 'PASSENGER',
          },
        ],
        expectedDecision: 'DENY',
        requiredDocumentIds: ['passport', 'no-visa'],
        requiredQuestionIds: ['ask-other-perm'],
        rationale:
          'Leaving Spain into non-Schengen Andorra ends the single Schengen entry whether you return to Spain or continue into France. Re-entering Schengen toward Toulouse (TLS) requires a second Schengen entry.',
        ruleIds: ['wc-ad-andorra-return'],
      };
    },
    'ID',
  );

  // 12. ESCALATE (HARD): TH citizen LGW -> BCN -> [GROUND] ALV -> [GROUND] BCN with smudged Schengen entry-count field
  add(
    12,
    (id, name) => {
      const pp = syntheticNumber('TH', id);
      return {
        archetype: 'Andorra Non-Schengen Return Trap',
        distinctionKey: 'th-smudged-schengen-entry-count',
        decisiveDistinction:
          'French Schengen C visa entry-count print (01 vs MULT) is smudged/unreadable and consular verification times out',
        difficulty: 'HARD',
        itinerary: [
          airLeg('LGW', 'BCN', 'ES', 'LANDSIDE', { scheduledDeparture: dep }),
          groundLeg('BCN', 'ALV', 'AD', 'LANDSIDE', true),
          groundLeg('ALV', 'BCN', 'ES', 'NONE', true),
        ],
        passenger: { displayName: name, nationality: 'TH' },
        assumptions: [
          'Under fictional carrier policy, when whether a Schengen visa grants single vs multiple entries is physically unreadable and consular verification times out, escalate rather than guessing.',
        ],
        documents: [
          passportDoc({
            issuingCountry: 'TH',
            holder: name,
            validFrom: '2022-06-01',
            validUntil: '2032-06-01',
            number: pp,
          }),
          visaDoc({
            id: 'fr-visa',
            issuingCountry: 'FR',
            holder: name,
            validFrom: '2026-11-15',
            validUntil: '2027-02-15',
            category: 'Schengen Short-Stay Visa (Type C)',
            destinationCountry: 'FR',
            entriesRemaining: 2,
            status: 'Entry-count print smudged (01 vs MULT unreadable)',
            number: syntheticNumber('FR', id, 'V1'),
          }),
        ],
        initiallyPresentedDocumentIds: ['passport', 'fr-visa'],
        clues: [
          'I asked the visa center for a multiple-entry visa specifically because of Andorra, though the printer ink smeared right over the entry-count box.',
        ],
        questions: [
          {
            id: 'check-consular',
            label:
              'Query carrier Schengen visa verification desk for entry-count record',
            response:
              'Verification desk timed out without confirming whether the visa was issued for 01 or MULT entries.',
            revealsDocumentIds: [],
            justified: true,
            kind: 'DOCUMENT_CHECK',
          },
          {
            id: 'ask-eu-rp',
            label:
              'Ask whether the passenger holds an EU/Schengen residence card',
            response: 'No EU residence card—only this French visa.',
            revealsDocumentIds: [],
            justified: true,
            kind: 'PASSENGER',
          },
        ],
        expectedDecision: 'ESCALATE',
        requiredDocumentIds: ['passport', 'fr-visa'],
        requiredQuestionIds: ['check-consular', 'ask-eu-rp'],
        rationale:
          'Whether the passenger can legally re-enter Spain from Andorra turns entirely on whether the visa is single- or multiple-entry. With the entry-count field unreadable and verification timed out, escalate under fictional carrier policy.',
        ruleIds: ['wc-ad-andorra-return', 'wc-carrier-escalation'],
      };
    },
    'TH',
  );

  // 13. CHECK_IN (EASY): ID citizen LGW -> LCA with valid multiple-entry Norwegian Schengen C visa (Cyprus equivalency!)
  add(
    13,
    (id, name) => {
      const pp = syntheticNumber('ID', id);
      return {
        archetype: 'Cyprus Non-Schengen EU Equivalency',
        distinctionKey: 'id-multi-schengen-clears-cyprus',
        decisiveDistinction:
          'Valid multiple-entry Norwegian Schengen C visa unlocks non-Schengen Republic of Cyprus under unilateral equivalency',
        difficulty: 'EASY',
        itinerary: [
          airLeg('LGW', 'LCA', 'CY', 'NONE', { scheduledDeparture: dep }),
        ],
        passenger: { displayName: name, nationality: 'ID' },
        assumptions: [
          'Passenger is visiting Larnaca for 6 days within the visa’s validity window; Indonesia is eligible for Cyprus’s Schengen-visa equivalency.',
        ],
        documents: [
          passportDoc({
            issuingCountry: 'ID',
            holder: name,
            validFrom: '2022-04-15',
            validUntil: '2032-04-15',
            number: pp,
          }),
          visaDoc({
            id: 'no-visa',
            issuingCountry: 'NO',
            holder: name,
            validFrom: '2026-09-01',
            validUntil: '2027-03-01',
            category: 'Schengen Short-Stay Visa (Type C — Multiple Entry)',
            destinationCountry: 'NO',
            entriesRemaining: 99,
            status: 'Multiple-entry Schengen C visa — valid through 2027-03-01',
            number: syntheticNumber('NO', id, 'V1'),
          }),
        ],
        initiallyPresentedDocumentIds: ['passport'],
        clues: [
          'I know Cyprus isn’t in the Schengen Area yet, so I don’t have a national Cypriot visa—does my multiple-entry Norwegian Schengen visa work for Larnaca?',
        ],
        questions: [
          {
            id: 'ask-schengen',
            label:
              'Inspect the Schengen visa for double/multiple-entry category and dates',
            response:
              'Here it is—a valid multiple-entry Category C Schengen visa issued by Norway.',
            revealsDocumentIds: ['no-visa'],
            justified: true,
            kind: 'PASSENGER',
          },
        ],
        expectedDecision: 'CHECK_IN',
        requiredDocumentIds: ['passport', 'no-visa'],
        requiredQuestionIds: ['ask-schengen'],
        rationale:
          'Although Cyprus sits outside the Schengen Area, it unilaterally recognizes valid double- or multiple-entry Category C Schengen visas for short stays up to 90 days.',
        ruleIds: ['wc-cy-schengen-equiv'],
      };
    },
    'ID',
  );

  // 14. DENY (MEDIUM): IN citizen LGW -> LCA with SINGLE-ENTRY French Schengen C visa (Cyprus rejects single-entry!)
  add(
    14,
    (id, name) => {
      const pp = syntheticNumber('IN', id);
      return {
        archetype: 'Cyprus Non-Schengen EU Equivalency',
        distinctionKey: 'in-single-entry-schengen-rejected-cyprus',
        decisiveDistinction:
          'Single-entry French Schengen C visa is explicitly NOT accepted under Cyprus’s Schengen equivalency (requires double or multiple entry)',
        difficulty: 'MEDIUM',
        itinerary: [
          airLeg('LGW', 'LCA', 'CY', 'NONE', { scheduledDeparture: dep }),
        ],
        passenger: { displayName: name, nationality: 'IN' },
        assumptions: [
          'Passenger holds no Cyprus national visa and no EU/Schengen residence card.',
        ],
        documents: [
          passportDoc({
            issuingCountry: 'IN',
            holder: name,
            validFrom: '2021-10-01',
            validUntil: '2031-10-01',
            number: pp,
          }),
          visaDoc({
            id: 'fr-visa',
            issuingCountry: 'FR',
            holder: name,
            validFrom: '2026-12-01',
            validUntil: '2027-01-31',
            category: 'Schengen Short-Stay Visa (Type C — SINGLE ENTRY)',
            destinationCountry: 'FR',
            entriesRemaining: 1,
            status: 'Number of entries: 01 (Single Entry)',
            number: syntheticNumber('FR', id, 'V1'),
          }),
        ],
        initiallyPresentedDocumentIds: ['passport', 'fr-visa'],
        clues: [
          'I heard Cyprus lets Indian tourists in with a Schengen visa—mine is unused and valid until the end of January!',
        ],
        questions: [
          {
            id: 'ask-other-visa',
            label:
              'Ask whether the passenger holds a Cyprus national visa, double/multi-entry Schengen visa, or EU residence card',
            response:
              'No national Cyprus visa and no EU residence card—just this single-entry French Schengen visa.',
            revealsDocumentIds: [],
            justified: true,
            kind: 'PASSENGER',
          },
        ],
        expectedDecision: 'DENY',
        requiredDocumentIds: ['passport', 'fr-visa'],
        requiredQuestionIds: ['ask-other-visa'],
        rationale:
          'Cyprus’s Schengen equivalency applies ONLY to double- or multiple-entry Category C Schengen visas (or Schengen residence permits). A single-entry Schengen visa is not accepted for entry to Larnaca.',
        ruleIds: ['wc-cy-schengen-equiv'],
      };
    },
    'IN',
  );

  // 15. DENY (MEDIUM): CN citizen LGW -> LCA with UK multiple-entry visitor visa only (not accepted by Cyprus)
  add(
    15,
    (id, name) => {
      const pp = syntheticNumber('CN', id);
      return {
        archetype: 'Cyprus Non-Schengen EU Equivalency',
        distinctionKey: 'cn-uk-visa-rejected-cyprus',
        decisiveDistinction:
          'UK multiple-entry visitor visa grants zero entry rights to EU member Cyprus (requires Cyprus visa or double/multi Schengen visa)',
        difficulty: 'MEDIUM',
        itinerary: [
          airLeg('LGW', 'LCA', 'CY', 'NONE', { scheduledDeparture: dep }),
        ],
        passenger: { displayName: name, nationality: 'CN' },
        assumptions: [
          'Passenger holds no Cyprus national visa, no double/multi-entry Schengen visa, and no EU residence card.',
        ],
        documents: [
          passportDoc({
            issuingCountry: 'CN',
            holder: name,
            validFrom: '2022-05-01',
            validUntil: '2032-05-01',
            number: pp,
          }),
          visaDoc({
            id: 'uk-visa',
            issuingCountry: 'GB',
            holder: name,
            validFrom: '2026-07-01',
            validUntil: '2028-07-01',
            category: 'UK Multiple-Entry Visitor Visa (2-year)',
            destinationCountry: 'GB',
            entriesRemaining: 99,
            number: syntheticNumber('GB', id, 'V1'),
          }),
        ],
        initiallyPresentedDocumentIds: ['passport', 'uk-visa'],
        clues: [
          'I’m flying out of Gatwick to Larnaca for five days of winter sun—my UK visitor visa is multiple-entry and valid until 2028.',
        ],
        questions: [
          {
            id: 'ask-cy-doc',
            label:
              'Ask whether the passenger holds a Cyprus visa, double/multi-entry Schengen visa, or EU residence card',
            response:
              'No Cyprus or Schengen visa—I thought Cyprus was still linked to UK visas because of the British bases on the island.',
            revealsDocumentIds: [],
            justified: true,
            kind: 'PASSENGER',
          },
        ],
        expectedDecision: 'DENY',
        requiredDocumentIds: ['passport', 'uk-visa'],
        requiredQuestionIds: ['ask-cy-doc'],
        rationale:
          'The Republic of Cyprus is an EU member state and does not accept UK visitor visas for entry. Without a national Cyprus visa, a double/multiple-entry Schengen visa, or a Schengen residence permit, boarding must be denied.',
        ruleIds: ['wc-cy-schengen-equiv'],
      };
    },
    'CN',
  );

  // 16. ESCALATE (HARD): TH citizen LGW -> LCA with double-entry DK Schengen visa ending 1 day before booked return ticket + rebooking check pending
  add(
    16,
    (id, name) => {
      const pp = syntheticNumber('TH', id);
      return {
        archetype: 'Cyprus Non-Schengen EU Equivalency',
        distinctionKey: 'th-double-schengen-return-rebook-pending',
        decisiveDistinction:
          'Double-entry Danish Schengen visa expires 2026-12-19 while return ticket still reads 2026-12-20; airline rebooking confirmation times out',
        difficulty: 'HARD',
        itinerary: [
          airLeg('LGW', 'LCA', 'CY', 'NONE', { scheduledDeparture: dep }),
        ],
        passenger: { displayName: name, nationality: 'TH' },
        assumptions: [
          'Cyprus Schengen equivalency requires visa validity covering the booked stay. Under fictional carrier policy, when a passenger claims a same-day return-flight move inside validity and GDS confirmation times out, escalate to a supervisor.',
        ],
        documents: [
          passportDoc({
            issuingCountry: 'TH',
            holder: name,
            validFrom: '2022-03-01',
            validUntil: '2032-03-01',
            number: pp,
          }),
          visaDoc({
            id: 'dk-visa',
            issuingCountry: 'DK',
            holder: name,
            validFrom: '2026-11-20',
            validUntil: '2026-12-19',
            category: 'Schengen Short-Stay Visa (Type C — Double Entry)',
            destinationCountry: 'DK',
            entriesRemaining: 2,
            status: 'Double-entry Schengen C visa — expires 2026-12-19',
            number: syntheticNumber('DK', id, 'V1'),
          }),
          onwardTicketDoc({
            id: 'cy-ticket',
            issuingCountry: 'CY',
            holder: name,
            validFrom: '2026-12-14',
            validUntil: '2026-12-20',
            bookingReference: 'AB-LCA-RB16',
            destinationCountry: 'GB',
            category: 'Return ticket · LCA → LGW currently listed 2026-12-20',
            status: 'CHANGE PENDING — requested move to 2026-12-19',
          }),
        ],
        initiallyPresentedDocumentIds: ['passport', 'dk-visa', 'cy-ticket'],
        clues: [
          'My double-entry Danish Schengen visa expires on 19 December—I just called reservations to pull my return flight forward from the 20th to the 19th so it fits!',
        ],
        questions: [
          {
            id: 'check-rebook',
            label:
              'Check reservations system for the confirmed 19 December return ticket',
            response:
              'Reservations feed still shows CHANGE PENDING and the ticketing desk verification timed out before cutoff.',
            revealsDocumentIds: [],
            justified: true,
            kind: 'DOCUMENT_CHECK',
          },
          {
            id: 'ask-other-visa',
            label: 'Ask whether the passenger holds a separate Cyprus visa',
            response:
              'No separate Cyprus visa—relying on the double-entry Schengen visa plus the earlier return flight.',
            revealsDocumentIds: [],
            justified: true,
            kind: 'PASSENGER',
          },
        ],
        expectedDecision: 'ESCALATE',
        requiredDocumentIds: ['passport', 'dk-visa', 'cy-ticket'],
        requiredQuestionIds: ['check-rebook', 'ask-other-visa'],
        rationale:
          'A double-entry Schengen C visa qualifies for Cyprus, but the stay must end within the visa’s validity (by 19 December). With the return-ticket change still pending confirmation after ticketing desk timeout, escalate under fictional carrier policy.',
        ruleIds: ['wc-cy-schengen-equiv', 'wc-carrier-escalation'],
      };
    },
    'TH',
  );

  const built = specs.map(buildVerifiedCase);
  return {
    cases: built.map((b) => b.passengerCase),
    coverage: built.map((b) => b.coverage),
  };
}

export function generateWeirdCasesPack(
  existingPassengerNames: Iterable<string>,
): GeneratedPack {
  const ids = new PassengerIdentityRegistry(existingPassengerNames);
  const ruleSnapshot = buildWeirdCasesRuleSnapshot();
  const transit = buildTransitNightmaresCases(ids);
  const paper = buildPaperTrapsCases(ids);
  const borders = buildSplitBordersCases(ids);

  const cases = [...transit.cases, ...paper.cases, ...borders.cases];
  const coverage = [
    ...transit.coverage,
    ...paper.coverage,
    ...borders.coverage,
  ];
  auditCoverageMatrix(coverage);

  const stages: Stage[] = [
    {
      id: '012-transit-zone-nightmares',
      title: 'Transit-Zone Nightmares',
      departureAirport: 'SIN',
      airline: 'Air Beluga',
      corridor: {
        series: 'Weird Cases',
        tagline:
          'U.S. zero airside transit, UK DATV vs landside TWOV limits, and China’s 240-hour third-region rule.',
        stops: ['LAX', 'LHR', 'PVG', 'HKG', 'YYZ'],
        sources: [SRC.usCbpEsta, SRC.ukDatv, SRC.chinaNia],
      },
      flightLabel:
        'Air Beluga · SIN (Singapore) → LAX / SFO · LHR (London) · PVG (Shanghai)',
      scheduledDeparture: '2026-12-14T15:20:00Z',
      verificationStatus: 'VERIFIED',
      notice:
        'Source-reviewed on 2026-12-14. Part of the Weird Cases parametric series (8 showcase passengers; all 16 cases rotate in Daily Shifts). Air Beluga, passengers, documents and operational checks are fictional.',
      caseIds: [
        'trn-003',
        'trn-006',
        'trn-007',
        'trn-005',
        'trn-009',
        'trn-012',
        'trn-013',
        'trn-016',
      ],
      tutorial:
        'You are staffing Singapore Changi (SIN) for long-haul connecting departures through three radically different transit regimes: the U.S. (no sterile airside transit), UK Heathrow (DATV exemptions & next-day landside TWOV), and Shanghai Pudong (240-hour third-region transit). Travel date: 14 December 2026.',
    },
    {
      id: '013-paper-traps-and-dual-citizenship',
      title: 'Paper Traps & Dual Citizenship',
      departureAirport: 'YYZ',
      airline: 'Air Beluga',
      corridor: {
        series: 'Weird Cases',
        tagline:
          'Dual-citizen home-passport mandates, VIOPP expired-booklet visas, non-biometric emergency passports, and Schengen’s 10-year issue clock.',
        stops: ['JFK', 'LHR', 'CDG', 'AMS', 'CPH'],
        sources: [SRC.usCbpCitizens, SRC.ukEta, SRC.euSchengen],
      },
      flightLabel:
        'Air Beluga · YYZ (Toronto) → JFK / ORD · LHR (London) · CDG / AMS / CPH',
      scheduledDeparture: '2026-12-14T18:45:00Z',
      verificationStatus: 'VERIFIED',
      notice:
        'Source-reviewed on 2026-12-14. Part of the Weird Cases parametric series (8 showcase passengers; all 16 cases rotate in Daily Shifts). Air Beluga, passengers, documents and operational checks are fictional.',
      caseIds: [
        'doc-002',
        'doc-005',
        'doc-003',
        'doc-004',
        'doc-010',
        'doc-009',
        'doc-014',
        'doc-012',
      ],
      tutorial:
        'You are working Toronto Pearson (YYZ) international departures where the traps live inside the documents themselves: dual U.S. and British citizenship rules, valid U.S. visas inside expired passports, non-electronic emergency passports, and Schengen’s dual 10-year issue / 3-month expiry clocks. Travel date: 14 December 2026.',
    },
    {
      id: '014-split-borders-and-enclaves',
      title: 'Split Borders, CTA & Enclaves',
      departureAirport: 'LGW',
      airline: 'Air Beluga',
      corridor: {
        series: 'Weird Cases',
        tagline:
          'UK–Ireland BIVS endorsements, Gibraltar’s July 2026 Schengen alignment, Andorra’s single-entry exit trap, and Cyprus equivalency.',
        stops: ['DUB', 'GIB', 'ALV', 'LCA'],
        sources: [SRC.ukBivs, SRC.ukGibraltar, SRC.ukAndorra, SRC.ukCyprus],
      },
      flightLabel:
        'Air Beluga · LGW (London Gatwick) → DUB · GIB → AGP · BCN → ALV · LCA',
      scheduledDeparture: '2026-12-14T10:15:00Z',
      verificationStatus: 'VERIFIED',
      notice:
        'Source-reviewed on 2026-12-14. Part of the Weird Cases parametric series (8 showcase passengers; all 16 cases rotate in Daily Shifts). Air Beluga, passengers, documents and operational checks are fictional.',
      caseIds: [
        'brd-002',
        'brd-001',
        'brd-006',
        'brd-004',
        'brd-010',
        'brd-005',
        'brd-014',
        'brd-012',
      ],
      tutorial:
        'You are checking in European short-haul departures at London Gatwick (LGW) where EU, Schengen, UK, and microstate borders refuse to line up: Ireland’s CTA/BIVS scheme, Gibraltar’s July 2026 Schengen alignment, non-Schengen Andorra road crossings, and Cyprus’s double/multi-entry Schengen rule. Travel date: 14 December 2026.',
    },
  ];

  const poolDifficulty = {
    EASY: { min: 1, max: 2 },
    MEDIUM: { min: 2, max: 3 },
    HARD: { min: 1, max: 2 },
  };
  const poolNotice =
    'Source-reviewed on 2026-12-14 against primary government publications. Generated deterministically from a reviewed parametric rule blueprint; Air Beluga, passengers, documents and operational checks are fictional.';

  const dailyPools: DailyPool[] = [
    {
      id: 'transit-nightmares-pool-v1',
      title: 'Transit-Zone Nightmares',
      flightLabel:
        'Air Beluga · Weird Cases (SIN global transit hub — 16-case pool)',
      tutorial: stages[0]!.tutorial,
      verificationStatus: 'VERIFIED',
      notice: poolNotice,
      dailyAlgorithmVersion: 'fnv1a32-mulberry32-v1',
      caseIds: transit.cases.map((c) => c.id),
      count: 6,
      difficulty: poolDifficulty,
    },
    {
      id: 'paper-traps-pool-v1',
      title: 'Paper Traps & Dual Citizenship',
      flightLabel:
        'Air Beluga · Weird Cases (YYZ document collision desk — 16-case pool)',
      tutorial: stages[1]!.tutorial,
      verificationStatus: 'VERIFIED',
      notice: poolNotice,
      dailyAlgorithmVersion: 'fnv1a32-mulberry32-v1',
      caseIds: paper.cases.map((c) => c.id),
      count: 6,
      difficulty: poolDifficulty,
    },
    {
      id: 'split-borders-pool-v1',
      title: 'Split Borders, CTA & Enclaves',
      flightLabel:
        'Air Beluga · Weird Cases (LGW European border desk — 16-case pool)',
      tutorial: stages[2]!.tutorial,
      verificationStatus: 'VERIFIED',
      notice: poolNotice,
      dailyAlgorithmVersion: 'fnv1a32-mulberry32-v1',
      caseIds: borders.cases.map((c) => c.id),
      count: 6,
      difficulty: poolDifficulty,
    },
  ];

  return { ruleSnapshot, cases, stages, dailyPools, coverage };
}

export function extractDocumentList(pack: GeneratedPack): TravelDocument[] {
  return pack.cases.flatMap((c) => c.documents);
}
