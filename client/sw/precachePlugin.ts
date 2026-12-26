import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { Plugin } from 'vite';

const listFiles = (dir: string, base = dir): string[] =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? listFiles(full, base) : [path.relative(base, full)];
  });

// Writes dist/sw.js: serviceWorker.js with the built files it keeps on the phone and a version
// taken from their contents, so the browser sees a new worker exactly when a file changed.
export const precachePlugin = (): Plugin => {
  let outDir = '';
  return {
    name: 'aeternus-precache',
    apply: 'build',
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      const files = listFiles(outDir)
        .filter((file) => file !== 'sw.js' && !file.endsWith('.map'))
        .sort();
      const hash = createHash('sha256');
      files.forEach((file) => hash.update(file).update(fs.readFileSync(path.join(outDir, file))));
      const urls = [...files.map((file) => `/${file.split(path.sep).join('/')}`)];
      const source = fs.readFileSync(path.resolve(__dirname, 'serviceWorker.js'), 'utf8');
      fs.writeFileSync(
        path.join(outDir, 'sw.js'),
        source
          .replace('__VERSION__', hash.digest('hex').slice(0, 12))
          .replace('__PRECACHE__', JSON.stringify(urls)),
      );
    },
  };
};
