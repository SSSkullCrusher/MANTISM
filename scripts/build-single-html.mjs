import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as esbuild from 'esbuild';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const publicAssetsDir = path.join(rootDir, 'public', 'assets');
const outDir = path.join(rootDir, 'mantism-standalone');
const outHtmlPath = path.join(outDir, 'index.html');

// Read original architectural assets verbatim as lossless base64 data URIs
function toDataUri(filename, mimeType) {
  const filePath = path.join(publicAssetsDir, filename);
  const buffer = fs.readFileSync(filePath);
  return {
    bytes: buffer.length,
    uri: `data:${mimeType};base64,${buffer.toString('base64')}`,
  };
}

const exterior = toDataUri('exterior.webp', 'image/webp');
const cutaway = toDataUri('top-floor-cutaway.jpg', 'image/jpeg');
const panorama = toDataUri('spa-sauna-panorama.webp', 'image/webp');

// Bundle the entire React + TypeScript + Three.js app into one IIFE (no external chunks)
const result = await esbuild.build({
  entryPoints: [path.join(rootDir, 'src', 'main.tsx')],
  bundle: true,
  minify: true,
  format: 'iife',
  target: ['es2020'],
  jsx: 'automatic',
  write: false,
  outdir: outDir,
  define: {
    'process.env.NODE_ENV': '"production"',
  },
});

let jsCode = '';
let cssCode = '';

for (const file of result.outputFiles) {
  if (file.path.endsWith('.js')) {
    jsCode = file.text;
  } else if (file.path.endsWith('.css')) {
    cssCode = file.text;
  }
}

if (!jsCode) {
  throw new Error('Failed to generate JS bundle');
}

// Inline exact original asset data URIs so the HTML file works standalone and on Vercel with zero extra files
jsCode = jsCode
  .replaceAll('"/assets/exterior.webp"', JSON.stringify(exterior.uri))
  .replaceAll("'/assets/exterior.webp'", JSON.stringify(exterior.uri))
  .replaceAll('"/assets/top-floor-cutaway.jpg"', JSON.stringify(cutaway.uri))
  .replaceAll("'/assets/top-floor-cutaway.jpg'", JSON.stringify(cutaway.uri))
  .replaceAll('"/assets/spa-sauna-panorama.webp"', JSON.stringify(panorama.uri))
  .replaceAll("'/assets/spa-sauna-panorama.webp'", JSON.stringify(panorama.uri));

// Escape any closing script tags inside bundled code safely
const safeJsCode = jsCode.replace(/<\/script>/gi, '<\\/script>');

const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
    <title>MANTISM — Interactive Architectural Experience</title>
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link
      href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600&family=Montserrat:wght@200;300;400;500;600&display=swap"
      rel="stylesheet"
    />
    <style>${cssCode}</style>
  </head>
  <body>
    <div id="root"></div>
    <script>${safeJsCode}</script>
  </body>
</html>
`;

fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(outHtmlPath, html, 'utf8');

const finalSize = fs.statSync(outHtmlPath).size;
console.log(`Built standalone HTML: ${outHtmlPath}`);
console.log(`  Total HTML size : ${(finalSize / (1024 * 1024)).toFixed(2)} MB (${finalSize.toLocaleString()} bytes)`);
console.log(`  Exterior asset  : ${exterior.bytes.toLocaleString()} bytes (inlined verbatim)`);
console.log(`  Cutaway asset   : ${cutaway.bytes.toLocaleString()} bytes (inlined verbatim)`);
console.log(`  Panorama asset  : ${panorama.bytes.toLocaleString()} bytes (inlined verbatim, 2048x1024)`);
