import { readFileSync, writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const htmlPath = join(__dirname, '../dist/index.html');

let html = readFileSync(htmlPath, 'utf8');

html = html.replace(/<script([^>]*?) type="module"([^>]*?) crossorigin([^>]*)>/g, '<script$1$2$3>');
html = html.replace(/<script([^>]*?) crossorigin([^>]*?) type="module"([^>]*)>/g, '<script$1$2$3>');
html = html.replace(/<link([^>]*?) crossorigin([^>]*)>/g, '<link$1$2>');
html = html.replace(/ crossorigin/g, '');
html = html.replace(/type="module"/g, '');

writeFileSync(htmlPath, html, 'utf8');
console.log('dist/index.html duzeltildi: crossorigin ve type=module kaldirildi');