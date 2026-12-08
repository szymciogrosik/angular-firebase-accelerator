import { copyFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

const filesToEnsure = [
  {
    src: 'src/environments/environment-example.ts',
    dest: 'src/environments/environment.ts',
  },
  {
    src: 'src/environments/gh-pages/variables.scss',
    dest: 'src/environments/variables.scss',
  },
];

for (const { src, dest } of filesToEnsure) {
  const srcPath = resolve(process.cwd(), src);
  const destPath = resolve(process.cwd(), dest);
  if (!existsSync(destPath) && existsSync(srcPath)) {
    copyFileSync(srcPath, destPath);
    console.log(`Created ${dest} from ${src}`);
  } else {
    console.log(`Skipped ${dest} (already exists)`);
  }
}
