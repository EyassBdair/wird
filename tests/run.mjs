// Runs the schedule scenarios against the app's real code, with a fake clock.
//   node tests/run.mjs            (Amman time)
//   WIRD_TZ=Europe/London node tests/run.mjs   (or TZ=...)
// The core and domain files are plain browser scripts; they load here into one shared scope,
// the same way the page loads them. Nothing from the screens is needed.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

process.env.TZ = process.env.WIRD_TZ || process.env.TZ || 'Asia/Amman';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const FILES = [
  'js/core/util.js',
  'js/core/dates.js',
  'js/core/storage.js',
  'js/domain/quran.js',
  'js/domain/plans.js',
  'js/domain/stats.js',
  'js/domain/reminders.js',
];

let NOW = 0;
const RealDate = Date;
class FakeDate extends RealDate {
  constructor(...a) {
    if (a.length) super(...a);
    else super(NOW);
  }
  static now() {
    return NOW;
  }
}
const store = new Map();
const ctx = {
  Date: FakeDate,
  Intl,
  console,
  crypto: globalThis.crypto,
  navigator: {},
  localStorage: {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
    clear: () => store.clear(),
  },
  // called by the domain code, defined by later layers in the app
  ntSync() {},
  render() {},
  yay() {},
  ntClear() {},
  // test clock: '2026-12-13 01:00' local time
  __at(s) {
    const [d, t = '00:00'] = s.split(' ');
    const [y, m, dd] = d.split('-').map(Number),
      [h, mi] = t.split(':').map(Number);
    NOW = new RealDate(y, m - 1, dd, h, mi).getTime();
  },
};
vm.createContext(ctx);
for (const f of FILES) vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f });
vm.runInContext('SUR = ' + fs.readFileSync(path.join(ROOT, 'data/surahs.json'), 'utf8'), ctx);
vm.runInContext(fs.readFileSync(path.join(ROOT, 'tests/scenarios.js'), 'utf8'), ctx, {
  filename: 'tests/scenarios.js',
});

const results = vm.runInContext('__results', ctx);
let failed = 0;
for (const r of results) {
  if (r.ok) console.log(`  ✓ ${r.name}`);
  else {
    failed++;
    console.log(`  ✗ ${r.name}\n      ${r.err.split('\n').join('\n      ')}`);
  }
}
console.log(`\n${results.length - failed} passed, ${failed} failed  (TZ=${process.env.TZ})`);
process.exit(failed ? 1 : 0);
