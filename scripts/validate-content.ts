import { loadContentFromDisk } from './lib/content';
import { validateLibraryFromDisk } from './lib/releases';
import { validateDocumentArtFromDisk } from './validate-document-art';
import { access } from 'node:fs/promises';

try {
  const content = await loadContentFromDisk(process.argv[2]);
  const library = await validateLibraryFromDisk(process.argv[2]);
  const art = await validateDocumentArtFromDisk(process.argv[2]);
  await access(
    new URL('../public/art/documents/issuer-patterns-v1.webp', import.meta.url),
  );
  await access(
    new URL(
      '../public/art/documents/issuer-patterns-corridors-v1.webp',
      import.meta.url,
    ),
  );
  console.log(
    `Document art: ${art.sourceDocuments} source documents and ${art.archiveDocuments} archived documents have explicit visual profiles.`,
  );
  const illustrative = content.cases.filter(
    (item) => item.verificationStatus === 'ILLUSTRATIVE_ONLY',
  ).length;
  console.log(
    `Validated ${content.manifest.contentVersion}: ${content.cases.length} cases ` +
      `(${illustrative} illustrative), ${content.ruleSnapshots.length} rule snapshot(s), ` +
      `${content.stages.length} stage(s), ${content.dailyPools.length} daily pool(s).`,
  );
  console.log(
    'Illustrative fixtures are excluded from public verified/daily modes.',
  );
  console.log(
    `Validated ${library.index.releases.length} immutable releases and ${library.index.dailySchedule.length} UTC daily boundary/boundaries.`,
  );
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
