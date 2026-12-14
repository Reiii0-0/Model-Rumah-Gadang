import fs from 'node:fs/promises';

const publicReferences = 'public/references';
const repositoryFiles = 'https://github.com/Reiii0-0/Model-Rumah-Gadang/blob/main';

await fs.mkdir(`${publicReferences}/generated`, { recursive: true });
await fs.cp('references/photos', `${publicReferences}/photos`, { recursive: true });
await fs.copyFile('docs/model-floor-plan.svg', `${publicReferences}/model-floor-plan.svg`);
await fs.copyFile('docs/model-floor-plan.svg', `${publicReferences}/denah-model.svg`);

const publicDocuments = [
  { source: 'references/sources.md', names: ['sources.md'] },
  {
    source: 'docs/scale-and-interior-research.md',
    names: ['scale-and-interior-research.md', 'research-scale-interior.md'],
  },
  {
    source: 'docs/carving-research.md',
    names: ['carving-research.md', 'riset-motif-pdikm.md'],
  },
  { source: 'references/generated/README.md', names: ['generated/README.md'] },
];

for (const { source, names } of publicDocuments) {
  const markdown = await fs.readFile(source, 'utf8');
  // Keep published links valid outside the Git checkout.
  const published = markdown
    .replaceAll('](../docs/model-floor-plan.svg)', '](model-floor-plan.svg)')
    .replaceAll('](../docs/scale-and-interior-research.md)', '](scale-and-interior-research.md)')
    .replaceAll('](../../docs/carving-research.md)', '](../carving-research.md)')
    .replaceAll('](koto-piliang-reconstruction-plan.md)', `](${repositoryFiles}/docs/koto-piliang-reconstruction-plan.md)`)
    .replace(/\]\(\.\.\/(docs|evidence|scripts)\//g, `](${repositoryFiles}/$1/`);
  for (const name of names) {
    await fs.writeFile(`${publicReferences}/${name}`, published);
  }
}
