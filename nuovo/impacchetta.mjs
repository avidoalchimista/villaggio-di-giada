// Un solo file html con tutto dentro, da aprire su telefono o computer.
import { build } from 'vite'; import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
const qui = dirname(fileURLToPath(import.meta.url)), fuori = mkdtempSync(join(tmpdir(), 'nuovo-'));
await build({ configFile: false, root: qui, logLevel: 'warn', build: { outDir: fuori, emptyOutDir: true, lib: { entry: join(qui, 'main.ts'), formats: ['iife'], name: 'Angolo', fileName: () => 'a.js' } } });
const js = readFileSync(join(fuori, 'a.js'), 'utf8').replaceAll('</script', '<\\/script');
const html = readFileSync(join(qui, 'index.html'), 'utf8').replace('<script type="module" src="./main.ts"></script>', () => `<script>setTimeout(() => {${js}\n}, 60)</script>`);
const dove = process.argv[2] ?? 'angolo.html'; writeFileSync(dove, html); console.log(dove, Math.round(html.length / 1024) + ' KB');
