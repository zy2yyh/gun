// Builds a completely standalone offline single-file HTML bundle at dist/gun.html.
// Uses Vite/Rollup IIFE format so double-clicking via file:// works across browsers with zero CORS or network requests.

import { build } from 'vite';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');
const tmpDir = path.join(distDir, '.singlefile-tmp');

async function buildSingleFile() {
  await fs.rm(distDir, { recursive: true, force: true });
  await fs.mkdir(tmpDir, { recursive: true });

  await build({
    root: rootDir,
    configFile: false,
    logLevel: 'warn',
    define: {
      'process.env.NODE_ENV': '"production"',
    },
    build: {
      outDir: tmpDir,
      emptyOutDir: true,
      target: 'es2020',
      minify: 'esbuild',
      sourcemap: false,
      cssCodeSplit: false,
      assetsInlineLimit: 100000000,
      lib: {
        entry: path.join(rootDir, 'src/main.js'),
        name: 'GunGameBundle',
        formats: ['iife'],
        fileName: () => 'bundle.iife.js',
      },
      rollupOptions: {
        output: {
          inlineDynamicImports: true,
        },
      },
    },
  });

  const jsCode = await fs.readFile(path.join(tmpDir, 'bundle.iife.js'), 'utf8');
  let cssCode = '';
  const files = await fs.readdir(tmpDir);
  for (const f of files) {
    if (f.endsWith('.css')) {
      cssCode += await fs.readFile(path.join(tmpDir, f), 'utf8');
    }
  }

  // Safely escape closing tags inside inlined JS/CSS so HTML parser never breaks prematurely.
  const safeJs = jsCode.replace(/<\/script/gi, '<\\/script');
  const safeCss = cssCode.replace(/<\/style/gi, '<\\/style');

  const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover" />
  <link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='6' fill='%230c1828'/%3E%3Cpath d='M6 16h20M16 6v20' stroke='%23f2b705' stroke-width='2.5'/%3E%3Ccircle cx='16' cy='16' r='5' fill='none' stroke='%23f2b705' stroke-width='2'/%3E%3C/svg%3E" />
  <title>gun</title>
  <style>${safeCss}</style>
</head>
<body>
  <div id="app">
    <div id="canvas-container"></div>
    <div id="ui-root"></div>
  </div>
  <script>${safeJs}</script>
</body>
</html>
`;

  const outHtmlPath = path.join(distDir, 'gun.html');
  await fs.writeFile(outHtmlPath, html, 'utf8');
  await fs.rm(tmpDir, { recursive: true, force: true });

  const stat = await fs.stat(outHtmlPath);
  const sizeKB = (stat.size / 1024).toFixed(1);
  const sizeMB = (stat.size / (1024 * 1024)).toFixed(3);

  // Verify zero external resource links in generated HTML
  const hasExternalTag = /<(?:script|link|img)[^>]+(?:src|href)\s*=\s*["']https?:/i.test(html);
  if (hasExternalTag) {
    throw new Error('Offline check failed: external network resource reference detected in dist/gun.html');
  }

  console.log(`[build] Generated ${outHtmlPath}`);
  console.log(`[build] Size: ${stat.size} bytes (${sizeKB} KB / ${sizeMB} MB) — budget: < 2.000 MB`);
  if (stat.size > 2 * 1024 * 1024) {
    console.warn('[build] WARNING: Bundle exceeded 2 MB target!');
  }
}

buildSingleFile().catch((err) => {
  console.error(err);
  process.exit(1);
});
