import { readFileSync, writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const htmlPath = join(__dirname, '../dist/index.html');

let html = readFileSync(htmlPath, 'utf8');

html = html.replace(/ crossorigin/g, '');
html = html.replace(/ type="module"/g, '');

const scriptMatch = html.match(/<script[^>]*src="[^"]*"[^>]*><\/script>/);
if (scriptMatch) {
    html = html.replace(scriptMatch[0], '');
    html = html.replace('</body>', `  ${scriptMatch[0]}\n</body>`);
}

writeFileSync(htmlPath, html, 'utf8');
console.log('dist/index.html duzeltildi: script body sonuna tasindi, crossorigin ve type=module kaldirildi');