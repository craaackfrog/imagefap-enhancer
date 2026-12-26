// Checks the built script: syntax, header, and tokens against the design system. Run: npm test
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..'), read = (...p) => fs.readFileSync(path.join(ROOT, ...p), 'utf8');
let fail = 0;
const ok = (c, m) => { if (!c) fail++; console.log((c ? 'PASS ' : 'FAIL ') + m); };

const code = read('dist', 'imagefap-enhancer.user.js');
const version = code.match(/@version\s+(\S+)/)[1];
ok(code === read('dist', `imagefap-enhancer.${version}.user.js`), 'the stable file matches version ' + version);

const url = 'https://raw.githubusercontent.com/craaackfrog/imagefap-enhancer/main/dist/imagefap-enhancer.user.js';
for (const key of ['updateURL', 'downloadURL']) ok(code.match(new RegExp(`@${key}\\s+(\\S+)`))[1] === url, key);

// Run the script against a minimal page and keep the stylesheet it adds.
const added = [];
const window = {};
const document = { createElement: () => ({}), head: { appendChild: (n) => added.push(n) } };
const run = () => vm.runInNewContext(code, { window, document, console: { log() {} } });
run(); run();
ok(added.length === 1, 'styles are added once, even if the script loads twice');

const tokens = (css, prefix) => Object.fromEntries(
  [...css.match(/:root \{([\s\S]*?)\n\}/)[1].replace(/\/\*[\s\S]*?\*\//g, '').matchAll(new RegExp(`--${prefix}-([\\w-]+):\\s*([^;]+);`, 'g'))]
    .map(([, name, value]) => [name, value.replaceAll(`--${prefix}-`, '--')]));
const want = tokens(read('docs', 'design-system', 'ds-tokens.css'), 'ds'), have = tokens(added[0].textContent, 'ife');
const names = [...new Set([...Object.keys(want), ...Object.keys(have)])];
const off = names.filter((n) => want[n] !== have[n]);
ok(names.length > 0 && !off.length, `${names.length} tokens match the design system${off.length ? ', except ' + off.join(', ') : ''}`);

process.exit(fail ? 1 : 0);
