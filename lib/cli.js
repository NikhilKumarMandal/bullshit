'use strict';

const fs = require('fs');
const path = require('path');
const { runSource, BSError } = require('./run');
const pkg = require('../package.json');

function readFileOrDie(filePath) {
  if (!fs.existsSync(filePath)) {
    console.error(`No such file: ${filePath}`);
    process.exit(1);
  }
  return fs.readFileSync(filePath, 'utf8');
}

function runFile(filePath) {
  const source = readFileOrDie(filePath);
  const filename = path.basename(filePath);
  try {
    runSource(source, { baseDir: path.dirname(path.resolve(filePath)) });
    return true;
  } catch (e) {
    if (e instanceof BSError) {
      console.error(`Per line ${e.line} of ${filename}: ${e.bsMessage}`);
      return false;
    }
    throw e;
  }
}

function cmdVersion() {
  console.log(`bullshit v${pkg.version}`);
}

function cmdNew(name) {
  if (!name) {
    console.error('Usage: bullshit new <name>');
    process.exit(1);
  }
  if (fs.existsSync(name)) {
    console.error(`Refusing to overwrite existing path: ${name}`);
    process.exit(1);
  }
  fs.mkdirSync(path.join(name, 'tests'), { recursive: true });

  const main = [
    'hi team',
    '',
    'btw your first Bullshit program',
    'announce "Hello, team!"',
    '',
    'best regards',
    '',
  ].join('\n');

  const maths = [
    'hi team',
    '',
    'btw a sanity check that maths still works',
    'align on 1 + 1 == 2',
    'align on estimate(2) == 6',
    'announce "Maths checks out."',
    '',
    'best regards',
    '',
  ].join('\n');

  fs.writeFileSync(path.join(name, 'main.bs'), main);
  fs.writeFileSync(path.join(name, 'tests', 'maths.bs'), maths);
  console.log(`Created ${name}/main.bs and ${name}/tests/maths.bs`);
}

function cmdRun(file) {
  const target = file || 'main.bs';
  const ok = runFile(target);
  process.exit(ok ? 0 : 1);
}

function cmdTest() {
  const testsDir = 'tests';
  if (!fs.existsSync(testsDir) || !fs.statSync(testsDir).isDirectory()) {
    console.error('No tests/ directory found.');
    process.exit(1);
  }
  const files = fs.readdirSync(testsDir).filter((f) => f.endsWith('.bs')).sort();
  if (files.length === 0) {
    console.error('No .bs files found in tests/.');
    process.exit(1);
  }

  let passed = 0;
  let failed = 0;
  for (const f of files) {
    const full = path.join(testsDir, f);
    process.stdout.write(`${f} ... `);
    const ok = runFile(full);
    if (ok) {
      console.log('PASS');
      passed++;
    } else {
      console.log('FAIL');
      failed++;
    }
  }
  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed > 0 ? 1 : 0);
}

function main(argv) {
  const [cmd, ...rest] = argv;
  switch (cmd) {
    case 'version':
    case '--version':
    case '-v':
      return cmdVersion();
    case 'new':
      return cmdNew(rest[0]);
    case 'run':
      return cmdRun(rest[0]);
    case 'test':
      return cmdTest();
    default:
      console.error('Usage: bullshit <version|new|run|test> [args]');
      process.exit(1);
  }
}

module.exports = { main };
