// Checks the built script: header, license, and tokens against the design system. Run: npm test
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..'), read = (...p) => fs.readFileSync(path.join(ROOT, ...p), 'utf8');
let fail = 0;
const ok = (c, m) => { if (!c) fail++; console.log((c ? 'PASS ' : 'FAIL ') + m); };

const code = read('dist', 'imagefap-enhancer.user.js'), upstream = read('upstream', 'god-mode.user.js');
const field = (src, key) => [...src.split('==/UserScript==')[0].matchAll(new RegExp(`^// @${key}\\s+(\\S+)`, 'gm'))].map((m) => m[1]).sort();
const version = field(code, 'version')[0];
ok(code === read('dist', `imagefap-enhancer.${version}.user.js`), 'the stable file matches version ' + version);
ok(!!new vm.Script(code), 'the syntax is valid');

const url = 'https://raw.githubusercontent.com/craaackfrog/imagefap-enhancer/main/dist/imagefap-enhancer.user.js';
for (const key of ['updateURL', 'downloadURL']) ok(field(code, key).join() === url, key);
for (const key of ['match', 'exclude', 'connect', 'grant', 'run-at']) ok(field(code, key).join() === field(upstream, key).join(), '@' + key + ' is the same as upstream');
ok(code.includes(read('LICENSE').trim()), 'the upstream license is included');

const tokens = (css, prefix) => Object.fromEntries(
  [...css.match(/^:root \{([\s\S]*?)\n\}/m)[1].replace(/\/\*[\s\S]*?\*\//g, '').matchAll(new RegExp(`--${prefix}-([\\w-]+):\\s*([^;]+);`, 'g'))]
    .map(([, name, value]) => [name, value.replaceAll(`--${prefix}-`, '--')]));
const want = tokens(read('docs', 'design-system', 'ds-tokens.css'), 'ds'), have = tokens(read('src', 'tokens.css'), 'ife');
const names = [...new Set([...Object.keys(want), ...Object.keys(have)])];
const off = names.filter((n) => want[n] !== have[n]);
ok(names.length > 0 && !off.length, `${names.length} tokens match the design system${off.length ? ', except ' + off.join(', ') : ''}`);

process.exit(fail ? 1 : 0);
