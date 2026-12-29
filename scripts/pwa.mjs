// Dopo l'export web: aggiunge manifest, icone e uso offline.
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
const base = '/app-ciclo/';
const walk = (d) => readdirSync(d).flatMap((f) => (statSync(`${d}/${f}`).isDirectory() ? walk(`${d}/${f}`) : [`${d}/${f}`]));
const html = readFileSync('dist/index.html', 'utf8').replace('</head>',
  `<link rel="manifest" href="${base}manifest.json"><link rel="apple-touch-icon" href="${base}apple-touch-icon.png"><meta name="theme-color" content="#A8325F"><meta name="apple-mobile-web-app-title" content="Ciclo"><script>if('serviceWorker' in navigator)navigator.serviceWorker.register('${base}sw.js')</script></head>`);
writeFileSync('dist/index.html', html);
writeFileSync('dist/404.html', html);
const files = walk('dist').filter((f) => !f.endsWith('sw.js'));
const hash = createHash('sha256'); files.forEach((f) => hash.update(readFileSync(f)));
const urls = [base, ...files.map((f) => base + f.slice(5))];
writeFileSync('dist/sw.js', `const C='ciclo-${hash.digest('hex').slice(0, 12)}',U=${JSON.stringify(urls)};
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(U)))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('ciclo-')&&n!==C).map(n=>caches.delete(n)))).then(()=>clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request).catch(()=>caches.match('${base}index.html'))))});`);
