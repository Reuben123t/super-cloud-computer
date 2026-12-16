const fs = require('node:fs');
const path = require('node:path');
const root = require('../package.json');
const dest = path.resolve('npm-package');
fs.mkdirSync(dest, { recursive: true });
for (const file of ['dist', 'electron', 'build/icon.png']) {
  const target = path.join(dest, file);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.cpSync(file, target, { recursive: true });
}
fs.writeFileSync(path.join(dest, 'package.json'), JSON.stringify({
  name: '@reuben123t/super-cloud-computer',
  version: root.version,
  description: root.description,
  repository: { type: 'git', url: 'git+https://github.com/Reuben123t/super-cloud-computer.git' },
  main: 'electron/main.cjs',
  bin: { 'super-cloud-computer': 'cli.cjs' },
  dependencies: { electron: root.devDependencies.electron },
  publishConfig: { registry: 'https://npm.pkg.github.com' }
}, null, 2));
fs.writeFileSync(path.join(dest, 'cli.cjs'), "#!/usr/bin/env node\nconst {spawn}=require('node:child_process');\nconst p=spawn(require('electron'),[__dirname,...process.argv.slice(2)],{stdio:'inherit'});\np.on('exit',code=>process.exit(code??1));\n");
