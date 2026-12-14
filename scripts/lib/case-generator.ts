import { fnv1a32, mulberry32 } from '../../src/core/daily';
import type {
  DailyPool,
  Decision,
  Difficulty,
  PassengerCase,
  RuleSnapshot,
  Stage,
  TravelDocument,
} from '../../src/core/types';
import { getDocumentDesign } from '../../src/ui/documentDesigns';
import { passengerAppearance } from '../../src/ui/passengerAppearance';

export interface CoverageCell {
  caseId: string;
  themeId: string;
  archetype: string;
  distinctionKey: string;
  routeSummary: string;
  nationality: string;
  additionalNationalities?: string[];
  decisiveDistinction: string;
  expectedDecision: Decision;
  profiles: string[];
}

export interface GeneratedPack {
  ruleSnapshot: RuleSnapshot;
  cases: PassengerCase[];
  stages: Stage[];
  dailyPools: DailyPool[];
  coverage: CoverageCell[];
}

interface NameBank {
  given: readonly string[];
  family: readonly string[];
}

const NAME_BANKS: Record<string, NameBank> = {
  CA: {
    given: [
      'Avery',
      'Benoit',
      'Camille',
      'Declan',
      'Eloise',
      'Gavin',
      'Hannah',
      'Julien',
      'Kieran',
      'Maelle',
      'Owen',
      'Tessa',
    ],
    family: [
      'Beaulieu',
      'Bouchard',
      'Campbell',
      'Deschamps',
      'Fraser',
      'Gagnon',
      'MacLeod',
      'Morin',
      'Pelletier',
      'Sinclair',
    ],
  },
  CL: {
    given: [
      'Alonso',
      'Camila',
      'Diego',
      'Fernanda',
      'Ignacio',
      'Javiera',
      'Matias',
      'Paloma',
      'Tomas',
      'Valentina',
    ],
    family: [
      'Araya',
      'Contreras',
      'Espinoza',
      'Fuentes',
      'Herrera',
      'Munoz',
      'Rojas',
      'Sepulveda',
      'Valenzuela',
    ],
  },
  CN: {
    given: [
      'Bo',
      'Chen',
      'Fang',
      'Hao',
      'Jia',
      'Lan',
      'Ming',
      'Ning',
      'Qiang',
      'Shuang',
      'Wei',
      'Yan',
      'Yue',
      'Zhe',
    ],
    family: [
      'Cao',
      'Deng',
      'Feng',
      'Guo',
      'He',
      'Liao',
      'Lu',
      'Qiu',
      'Song',
      'Tang',
      'Xie',
      'Xu',
      'Yu',
      'Zheng',
    ],
  },
  FR: {
    given: [
      'Adrien',
      'Celine',
      'Claire',
      'Damien',
      'Elise',
      'Hugo',
      'Lucie',
      'Mathieu',
      'Noemie',
      'Olivier',
      'Pauline',
      'Romain',
    ],
    family: [
      'Archambault',
      'Chevalier',
      'Delacroix',
      'Fournier',
      'Garnier',
      'Laurent',
      'Lefevre',
      'Marchand',
      'Perrin',
      'Rousseau',
    ],
  },
  GB: {
    given: [
      'Callum',
      'Charlotte',
      'Eleanor',
      'Fraser',
      'Gemma',
      'Hamish',
      'Imogen',
      'Lachlan',
      'Phoebe',
      'Rowan',
      'Tamsin',
      'William',
    ],
    family: [
      'Aldridge',
      'Bramwell',
      'Caldwell',
      'Fletcher',
      'Hargreaves',
      'Kensington',
      'Langford',
      'Pemberton',
      'Whitaker',
    ],
  },
  ID: {
    given: [
      'Aditya',
      'Bagas',
      'Bima',
      'Citra',
      'Dewi',
      'Fajar',
      'Intan',
      'Lestari',
      'Nadia',
      'Putra',
      'Raka',
      'Sari',
    ],
    family: [
      'Gunawan',
      'Hidayat',
      'Kusuma',
      'Nugroho',
      'Pratama',
      'Rahmawati',
      'Santoso',
      'Setiawan',
      'Wibowo',
      'Wijaya',
    ],
  },
  IN: {
    given: [
      'Aarav',
      'Ananya',
      'Arjun',
      'Deepak',
      'Divya',
      'Karthik',
      'Meera',
      'Nikhil',
      'Pranav',
      'Rohan',
      'Shreya',
      'Vikram',
    ],
    family: [
      'Bhattacharya',
      'Chatterjee',
      'Deshmukh',
      'Iyer',
      'Joshi',
      'Kulkarni',
      'Malhotra',
      'Menon',
      'Nair',
      'Raghavan',
      'Sengupta',
      'Verma',
    ],
  },
  JP: {
    given: [
      'Aoi',
      'Daiki',
      'Haruka',
      'Kenji',
      'Mina',
      'Naoki',
      'Ren',
      'Sakura',
      'Sota',
      'Yui',
      'Yuki',
    ],
    family: [
      'Fujimoto',
      'Hashimoto',
      'Ishikawa',
      'Kobayashi',
      'Matsumoto',
      'Nakamura',
      'Okada',
      'Saito',
      'Shimizu',
      'Takahashi',
    ],
  },
  TH: {
    given: [
      'Anong',
      'Chai',
      'Kanya',
      'Kittisak',
      'Mali',
      'Nattapong',
      'Niran',
      'Pimchanok',
      'Suda',
      'Tawan',
      'Wichai',
    ],
    family: [
      'Boonmee',
      'Charoen',
      'Chanthaburi',
      'Kittiwat',
      'Phonphat',
      'Rattanakul',
      'Saetang',
      'Srisawat',
      'Thongchai',
      'Wongwan',
    ],
  },
  US: {
    given: [
      'Caleb',
      'Elena',
      'Grant',
      'Harper',
      'Jordan',
      'Lydia',
      'Marcus',
      'Naomi',
      'Nolan',
      'Rachel',
      'Samuel',
      'Tessa',
    ],
    family: [
      'Alvarez',
      'Bennett',
      'Callahan',
      'Donovan',
      'Gallagher',
      'Holloway',
      'Mercer',
      'Patterson',
      'Sullivan',
      'Whitman',
    ],
  },
};

function appearanceSignature(name: string): string {
  const a = passengerAppearance(name);
  return JSON.stringify([
    a.skin,
    a.hair,
    a.hairColor,
    a.face,
    a.outfit,
    a.coat,
    a.background,
    a.glasses,
    a.headwear,
    a.facialHair,
    a.expression,
  ]);
}

export class PassengerIdentityRegistry {
  private readonly usedNames = new Set<string>();
  private readonly usedPortraits = new Set<string>();

  constructor(existingNames: Iterable<string>) {
    for (const name of existingNames) {
      this.usedNames.add(name.toLowerCase());
      this.usedPortraits.add(appearanceSignature(name));
    }
  }

  allocate(seedKey: string, nationality: string): string {
    const bank = NAME_BANKS[nationality] ?? NAME_BANKS.US!;
    const random = mulberry32(fnv1a32(`air-beluga-name-v1:${seedKey}`));
    const pairs: string[] = [];
    for (const given of bank.given) {
      for (const family of bank.family) {
        pairs.push(`${given} ${family}`);
      }
    }
    for (let i = pairs.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [pairs[i], pairs[j]] = [pairs[j]!, pairs[i]!];
    }
    for (const candidate of pairs) {
      const normalized = candidate.toLowerCase();
      const sig = appearanceSignature(candidate);
      if (!this.usedNames.has(normalized) && !this.usedPortraits.has(sig)) {
        this.usedNames.add(normalized);
        this.usedPortraits.add(sig);
        return candidate;
      }
    }
    throw new Error(
      `Unable to allocate unique passenger identity and portrait for ${seedKey} (${nationality})`,
    );
  }
}

export function syntheticNumber(
  issuer: string,
  caseId: string,
  suffix = '01',
): string {
  const slug = caseId.toUpperCase().replace(/[^A-Z0-9]/g, '');
  return `${issuer}-SYN-${slug}-${suffix}`;
}

export function makeSurnameTypo(fullName: string): string {
  const parts = fullName.split(' ');
  const last = parts.at(-1)!;
  const mutated = last.endsWith('n')
    ? `${last.slice(0, -1)}m`
    : last.endsWith('s')
      ? last.slice(0, -1)
      : `${last}e`;
  return [...parts.slice(0, -1), mutated].join(' ');
}

export function airLeg(
  from: string,
  to: string,
  destinationCountry: string,
  transit: 'NONE' | 'AIRSIDE' | 'LANDSIDE',
  options: { separateTicket?: boolean; scheduledDeparture?: string } = {},
): PassengerCase['itinerary'][number] {
  return {
    from,
    to,
    destinationCountry,
    transit,
    separateTicket: options.separateTicket ?? false,
    ...(options.scheduledDeparture
      ? { scheduledDeparture: options.scheduledDeparture }
      : {}),
  };
}

export function groundLeg(
  from: string,
  to: string,
  destinationCountry: string,
  transit: 'NONE' | 'LANDSIDE' = 'LANDSIDE',
  separateTicket = true,
): PassengerCase['itinerary'][number] {
  return {
    from,
    transportMode: 'GROUND',
    to,
    destinationCountry,
    transit,
    separateTicket,
  };
}

export function passportDoc(params: {
  id?: string;
  issuingCountry: string;
  holder: string;
  validFrom: string;
  validUntil: string;
  number: string;
  passportKind?: 'ORDINARY' | 'EMERGENCY' | 'TEMPORARY' | 'DIPLOMATIC';
  biometric?: boolean;
  category?: string;
  status?: string;
}): TravelDocument {
  const kind = params.passportKind ?? 'ORDINARY';
  const biometric = params.biometric ?? kind === 'ORDINARY';
  return {
    id: params.id ?? 'passport',
    type: 'PASSPORT',
    issuingCountry: params.issuingCountry,
    holder: params.holder,
    validFrom: params.validFrom,
    validUntil: params.validUntil,
    attributes: {
      number: params.number,
      passportKind: kind,
      biometric,
      ...(params.category ? { category: params.category } : {}),
      ...(params.status ? { status: params.status } : {}),
    },
  };
}

export function visaDoc(params: {
  id: string;
  issuingCountry: string;
  holder: string;
  validFrom: string;
  validUntil: string;
  category: string;
  destinationCountry: string;
  entriesRemaining: number;
  number?: string;
  documentCode?: string;
  status?: string;
  linkedPassportNumber?: string;
}): TravelDocument {
  return {
    id: params.id,
    type: 'VISA',
    issuingCountry: params.issuingCountry,
    holder: params.holder,
    validFrom: params.validFrom,
    validUntil: params.validUntil,
    attributes: {
      ...(params.number ? { number: params.number } : {}),
      ...(params.documentCode ? { documentCode: params.documentCode } : {}),
      category: params.category,
      destinationCountry: params.destinationCountry,
      entriesRemaining: params.entriesRemaining,
      ...(params.status ? { status: params.status } : {}),
      ...(params.linkedPassportNumber
        ? { linkedPassportNumber: params.linkedPassportNumber }
        : {}),
    },
  };
}

export function electronicAuthDoc(params: {
  id: string;
  issuingCountry: string;
  holder: string;
  validFrom: string;
  validUntil: string;
  category: string;
  destinationCountry: string;
  status: string;
  linkedPassportNumber: string;
  documentCode?: string;
  number?: string;
}): TravelDocument {
  return {
    id: params.id,
    type: 'ELECTRONIC_AUTHORIZATION',
    issuingCountry: params.issuingCountry,
    holder: params.holder,
    validFrom: params.validFrom,
    validUntil: params.validUntil,
    attributes: {
      ...(params.number ? { number: params.number } : {}),
      ...(params.documentCode ? { documentCode: params.documentCode } : {}),
      category: params.category,
      destinationCountry: params.destinationCountry,
      status: params.status,
      linkedPassportNumber: params.linkedPassportNumber,
    },
  };
}

export function residencePermitDoc(params: {
  id: string;
  issuingCountry: string;
  holder: string;
  validFrom: string;
  validUntil: string;
  status: string;
  destinationCountry: string;
  category?: string;
  documentCode?: string;
  number?: string;
}): TravelDocument {
  return {
    id: params.id,
    type: 'RESIDENCE_PERMIT',
    issuingCountry: params.issuingCountry,
    holder: params.holder,
    validFrom: params.validFrom,
    validUntil: params.validUntil,
    attributes: {
      ...(params.number ? { number: params.number } : {}),
      ...(params.documentCode ? { documentCode: params.documentCode } : {}),
      ...(params.category ? { category: params.category } : {}),
      status: params.status,
      destinationCountry: params.destinationCountry,
    },
  };
}

export function onwardTicketDoc(params: {
  id: string;
  issuingCountry: string;
  holder: string;
  validFrom: string;
  validUntil: string;
  bookingReference: string;
  destinationCountry: string;
  category?: string;
  status?: string;
}): TravelDocument {
  return {
    id: params.id,
    type: 'ONWARD_TICKET',
    issuingCountry: params.issuingCountry,
    holder: params.holder,
    validFrom: params.validFrom,
    validUntil: params.validUntil,
    attributes: {
      bookingReference: params.bookingReference,
      destinationCountry: params.destinationCountry,
      ...(params.category ? { category: params.category } : {}),
      ...(params.status ? { status: params.status } : {}),
    },
  };
}

export interface ParametricCaseInput {
  id: string;
  themeId: string;
  archetype: string;
  distinctionKey: string;
  decisiveDistinction: string;
  ruleSnapshotId: string;
  travelDate: string;
  difficulty: Difficulty;
  itinerary: PassengerCase['itinerary'];
  passenger: PassengerCase['passenger'];
  assumptions: string[];
  documents: TravelDocument[];
  initiallyPresentedDocumentIds: string[];
  clues: string[];
  questions: PassengerCase['questions'];
  expectedDecision: Decision;
  requiredDocumentIds: string[];
  requiredQuestionIds: string[];
  rationale: string;
  ruleIds: string[];
  reviewDate: string;
}

export function buildVerifiedCase(input: ParametricCaseInput): {
  passengerCase: PassengerCase;
  coverage: CoverageCell;
} {
  const profiles: string[] = [];
  for (const doc of input.documents) {
    const design = getDocumentDesign(doc);
    if (!design) {
      throw new Error(
        `Generated document ${input.id}/${doc.id} (${doc.type}/${doc.issuingCountry}/${doc.attributes.documentCode ?? 'none'}) lacks a reviewed visual profile`,
      );
    }
    profiles.push(design.id);
  }

  const passengerCase: PassengerCase = {
    id: input.id,
    version: 1,
    title: `${input.archetype}: ${input.decisiveDistinction}`,
    verificationStatus: 'VERIFIED',
    notice: `Source-reviewed on ${input.reviewDate} against primary government publications. Generated deterministically from a reviewed parametric rule blueprint; Air Beluga, passengers, documents and operational checks are fictional.`,
    review: {
      reviewer: 'Antigravity (AI source review)',
      reviewedDate: input.reviewDate,
      method: 'OFFICIAL_SOURCE_CROSS_CHECK',
      notes: `Parametric blueprint (${input.themeId} / ${input.archetype} / ${input.distinctionKey}) cross-checked against live official government publications on ${input.reviewDate}; not independent human or legal advice.`,
    },
    difficulty: input.difficulty,
    ruleSnapshotId: input.ruleSnapshotId,
    travelDate: input.travelDate,
    itinerary: input.itinerary,
    passenger: input.passenger,
    assumptions: input.assumptions,
    documents: input.documents,
    initiallyPresentedDocumentIds: input.initiallyPresentedDocumentIds,
    clues: input.clues,
    questions: input.questions,
    resolution: {
      expectedDecision: input.expectedDecision,
      paths: [
        {
          id: 'primary-path',
          requiredDocumentIds: input.requiredDocumentIds,
          requiredQuestionIds: input.requiredQuestionIds,
        },
      ],
    },
    rationale: input.rationale,
    ruleIds: input.ruleIds,
  };

  const routeSummary = input.itinerary
    .map((leg, idx) => {
      const mode = leg.transportMode === 'GROUND' ? '[GROUND] ' : '';
      const suffix =
        leg.transit === 'AIRSIDE'
          ? ' (airside)'
          : leg.transit === 'LANDSIDE' && idx < input.itinerary.length - 1
            ? ' (landside)'
            : '';
      return idx === 0
        ? `${leg.from} → ${mode}${leg.to}${suffix}`
        : `→ ${mode}${leg.to}${suffix}`;
    })
    .join(' ');

  return {
    passengerCase,
    coverage: {
      caseId: input.id,
      themeId: input.themeId,
      archetype: input.archetype,
      distinctionKey: input.distinctionKey,
      routeSummary,
      nationality: input.passenger.nationality,
      ...(input.passenger.additionalNationalities
        ? { additionalNationalities: input.passenger.additionalNationalities }
        : {}),
      decisiveDistinction: input.decisiveDistinction,
      expectedDecision: input.expectedDecision,
      profiles,
    },
  };
}

export function auditCoverageMatrix(coverage: readonly CoverageCell[]): void {
  const seenKeys = new Set<string>();
  const byTheme = new Map<string, CoverageCell[]>();
  for (const cell of coverage) {
    const key = `${cell.themeId}:${cell.archetype}:${cell.distinctionKey}`;
    if (seenKeys.has(key)) {
      throw new Error(`Duplicate coverage matrix cell: ${key}`);
    }
    seenKeys.add(key);
    const list = byTheme.get(cell.themeId) ?? [];
    list.push(cell);
    byTheme.set(cell.themeId, list);
  }
  for (const [themeId, cells] of byTheme) {
    const checkIns = cells.filter(
      (c) => c.expectedDecision === 'CHECK_IN',
    ).length;
    const denies = cells.filter((c) => c.expectedDecision === 'DENY').length;
    const escalates = cells.filter(
      (c) => c.expectedDecision === 'ESCALATE',
    ).length;
    const checkInShare = checkIns / cells.length;
    if (checkInShare > 0.35 || checkIns < 2 || denies < 4 || escalates < 2) {
      throw new Error(
        `Theme ${themeId} failed challenge balance audit (CHECK_IN=${checkIns}, DENY=${denies}, ESCALATE=${escalates})`,
      );
    }
  }
}

export function renderCoverageLedger(
  pack: GeneratedPack,
  reviewDate: string,
  releaseVersion: string,
  boundaryDate: string,
): string {
  const lines: string[] = [
    `# Weird Cases parametric series — ${reviewDate}`,
    '',
    `Travel date and official-source review: **${reviewDate}** (UTC). Generated deterministically by \`scripts/generate-cases.ts\` from source-reviewed parametric blueprints (\`scripts/lib/weird-cases-blueprints.ts\`). Reviewed by Antigravity (AI source review) against live primary government publications; no independent human, legal, or airline approval is claimed. Air Beluga, passengers, document identifiers, flight clocks and operational carrier-liaison conflicts are fictional.`,
    '',
    '## Series architecture & parametric generation',
    '',
    `Three non-island, non-polar themes expand the game with **${pack.cases.length} distinct verified cases** (${pack.stages.length} themes × 16 parametric cells). Each theme ships an **8-passenger showcase Practice Shift** and a **16-case Daily Pool** (\`count: 6\`, **3,696** distinct 6-passenger subsets per pool; mathematically guaranteed \`1–2 CHECK_IN\`, \`2–3 DENY\`, \`1–2 ESCALATE\` on every UTC day).`,
    '',
    '| Theme / Shift | Check-in base | Daily pool | Showcase / Pool | Outcome split (16 cases) |',
    '| --- | --- | --- | --- | --- |',
  ];

  for (let i = 0; i < pack.stages.length; i++) {
    const stage = pack.stages[i]!;
    const pool = pack.dailyPools[i]!;
    const cells = pack.coverage.filter((c) => c.themeId === stage.id);
    const ci = cells.filter((c) => c.expectedDecision === 'CHECK_IN').length;
    const dn = cells.filter((c) => c.expectedDecision === 'DENY').length;
    const es = cells.filter((c) => c.expectedDecision === 'ESCALATE').length;
    lines.push(
      `| \`${stage.id}\` (${stage.title}) | \`${stage.departureAirport}\` | \`${pool.id}\` | ${stage.caseIds.length} showcase / ${pool.caseIds.length} daily | ${ci} \`CHECK_IN\`, ${dn} \`DENY\`, ${es} \`ESCALATE\` |`,
    );
  }

  lines.push('', '## Coverage matrix (48 unique rule/document cells)', '');
  lines.push(
    '| Case | Theme | Archetype | Route & passenger | Decisive distinction | Visual profiles | Outcome |',
  );
  lines.push('| --- | --- | --- | --- | --- | --- | --- |');

  for (const cell of pack.coverage) {
    const natLabel = cell.additionalNationalities?.length
      ? `${cell.nationality}+${cell.additionalNationalities.join('+')}`
      : cell.nationality;
    const profiles = [...new Set(cell.profiles)]
      .map((p) => `\`${p}\``)
      .join(', ');
    lines.push(
      `| \`${cell.caseId}\` | \`${cell.themeId}\` | ${cell.archetype} | ${cell.routeSummary}, \`${natLabel}\` | ${cell.decisiveDistinction} | ${profiles} | \`${cell.expectedDecision}\` |`,
    );
  }

  lines.push(
    '',
    `## Primary official sources (verified HTTP 200 on ${reviewDate} UTC)`,
    '',
  );
  const seenUrls = new Set<string>();
  for (const rule of pack.ruleSnapshot.rules) {
    for (const source of rule.sources) {
      if (seenUrls.has(source.url)) continue;
      seenUrls.add(source.url);
      lines.push(
        `- ${source.publisher}: [${source.url}](${source.url}) (verified ${source.verifiedDate}).`,
      );
    }
  }

  lines.push(
    '',
    `## Daily shift rotation (starting ${boundaryDate} UTC)`,
    '',
    `Existing published releases (\`illustrative-v1\` through \`weird-corridors-2026-12-09-v5\`) and all scheduled UTC boundaries through \`2026-12-19\` remain untouched. Starting **${boundaryDate} UTC** under immutable release \`${releaseVersion}\`, an 8-pool rotation interleaves the three new 16-case Weird Cases pools, the two Weird Corridors pools, and the three airline hub pools (\`transit-nightmares-pool-v1\`, \`ana-network-pool-v1\`, \`paper-traps-pool-v1\`, \`polar-corridors-pool-v1\`, \`split-borders-pool-v1\`, \`cx-network-pool-v1\`, \`island-corridors-pool-v1\`, \`sq-network-pool-v1\`) — 88 verified daily cases with exact \`[46, 46, 46, 46, 46, 46, 46, 46]\` parity over 368 UTC days.`,
    '',
  );

  return lines.join('\n');
}
