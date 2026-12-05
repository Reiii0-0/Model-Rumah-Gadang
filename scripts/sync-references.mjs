import fs from 'node:fs/promises';

await fs.mkdir('public/references', { recursive: true });
await fs.cp('references/photos', 'public/references/photos', { recursive: true });
await fs.copyFile('references/sources.md', 'public/references/sources.md');
await fs.copyFile('references/research-scale-interior.md', 'public/references/research-scale-interior.md');
await fs.mkdir('public/references/generated', { recursive: true });
await fs.copyFile('references/generated/README.md', 'public/references/generated/README.md');

await fs.copyFile('references/riset-motif-pdikm.md', 'public/references/riset-motif-pdikm.md');
await fs.copyFile('docs/denah-model.svg', 'public/references/denah-model.svg');
