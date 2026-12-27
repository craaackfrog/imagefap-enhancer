#!/usr/bin/env python3
"""Join src/ into dist/imagefap-enhancer.<version>.user.js: the header, the license, the shared UI, the styles, then the scripts."""
import hashlib, pathlib, re, sys

root = pathlib.Path(__file__).parent


def read(path):
    return path.read_bytes().decode('utf-8')


# The shared UI is a copy: a hand edit would be lost with the next update.
stamp, ui = (root / 'src' / '02-enhancer-ui.js').read_bytes().split(b'\n', 1)
if hashlib.sha256(ui).hexdigest().encode() not in stamp:
    sys.exit('src/02-enhancer-ui.js was edited by hand. Change the enhancer-ui repo and copy its build here.')

header, shared_ui, *scripts = [read(p) for p in sorted((root / 'src').glob('*.js'))]
styles = ''.join(read(p) for p in sorted((root / 'src' / 'styles').glob('*.css')))
if re.search(r'`|\$\{', styles):
    sys.exit('The styles go inside a JavaScript template: no backticks or ${')

version = re.search(r'^// @version\s+(\S+)', header, re.M).group(1)
code = f'''{header}
/*
Based on ImageFap GOD Mode 4.0.0 by Shawn Parker: https://sleazyfork.org/en/scripts/593471

{read(root / 'LICENSE').strip()}
*/

{shared_ui}
const head_inject = `
<meta name="google" content="notranslate">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="content-language" content="en">
<style id="pf-godmode-styles">
${{DS.CSS}}
{styles}</style>
`;
const IFE_VERSION = '{version}';
''' + ''.join(scripts)

out = root / 'dist' / f'imagefap-enhancer.{version}.user.js'
out.parent.mkdir(exist_ok=True)
out.write_bytes(code.encode('utf-8'))
# Same file under a name that never changes: the address Tampermonkey checks for updates.
(out.parent / 'imagefap-enhancer.user.js').write_bytes(out.read_bytes())
print(out.relative_to(root))
