import fs from 'node:fs/promises';

const publicReferences = 'public/references';
const repositoryFiles = 'https://github.com/Reiii0-0/Model-Rumah-Gadang/blob/main';

await fs.mkdir(`${publicReferences}/generated`, { recursive: true });
await fs.cp('references/photos', `${publicReferences}/photos`, { recursive: true });
await fs.copyFile('docs/model-floor-plan.svg', `${publicReferences}/model-floor-plan.svg`);
// Preserve previously published URLs when the repository filenames change.
await fs.copyFile('docs/model-floor-plan.svg', `${publicReferences}/denah-model.svg`);
const legacyNames = {
  'scale-and-interior-research.md': 'research-scale-interior.md',
  'carving-research.md': 'riset-motif-pdikm.md',
};

for (const name of ['sources.md', 'scale-and-interior-research.md', 'carving-research.md']) {
  const markdown = await fs.readFile(`references/${name}`, 'utf8');
  // Keep links usable when the source notes are opened outside the repository.
  const published = markdown
    .replaceAll('](../docs/model-floor-plan.svg)', '](model-floor-plan.svg)')
    .replace(/\]\(\.\.\/(docs|evidence|scripts)\//g, `](${repositoryFiles}/$1/`);
  await fs.writeFile(`${publicReferences}/${name}`, published);
  if (legacyNames[name]) await fs.writeFile(`${publicReferences}/${legacyNames[name]}`, published);
}

await fs.copyFile('references/generated/README.md', `${publicReferences}/generated/README.md`);
