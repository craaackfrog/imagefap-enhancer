// Runs every test file at the same time. Run: npm test
const { spawn } = require('child_process'); const fs = require('fs'), path = require('path');
for (const file of fs.readdirSync(__dirname).filter((name) => name.endsWith('.test.js'))) {
  let output = '';
  const child = spawn(process.execPath, [path.join(__dirname, file)]);
  for (const stream of [child.stdout, child.stderr]) stream.on('data', (data) => { output += data; });
  child.on('close', (code) => { console.log(`${file}\n${output}`); if (code) process.exitCode = 1; });
}
