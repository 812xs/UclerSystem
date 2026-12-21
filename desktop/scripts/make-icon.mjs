// Marka ikonu: mavi yuvarlak kare + QR benzeri desen. build/icon.png ve build/icon.ico üretir.
import sharp from 'sharp';
import fs from 'fs';
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2F8BFF"/><stop offset="1" stop-color="#0956C7"/></linearGradient></defs>
<rect width="256" height="256" rx="56" fill="url(#g)"/>
<g fill="#fff"><path fill-rule="evenodd" d="M48 48h64v64H48zM68 68v24h24V68z"/><path fill-rule="evenodd" d="M144 48h64v64h-64zM164 68v24h24V68z"/><path fill-rule="evenodd" d="M48 144h64v64H48zM68 164v24h24v-24z"/>
<rect x="144" y="144" width="24" height="24"/><rect x="184" y="144" width="24" height="24"/><rect x="164" y="164" width="24" height="24"/><rect x="144" y="184" width="24" height="24"/><rect x="184" y="184" width="24" height="24"/></g></svg>`;
fs.mkdirSync('build', { recursive: true });
const png = await sharp(Buffer.from(svg)).resize(256, 256).png().toBuffer();
fs.writeFileSync('build/icon.png', png);
// PNG yüklü tek görüntülü ICO
const h = Buffer.alloc(22);
h.writeUInt16LE(0, 0); h.writeUInt16LE(1, 2); h.writeUInt16LE(1, 4);
h[6] = 0; h[7] = 0; h[8] = 0; h[9] = 0; h.writeUInt16LE(1, 10); h.writeUInt16LE(32, 12);
h.writeUInt32LE(png.length, 14); h.writeUInt32LE(22, 18);
fs.writeFileSync('build/icon.ico', Buffer.concat([h, png]));
console.log('icon ok', png.length);
