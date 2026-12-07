import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { closeSync, openSync, readSync } from 'node:fs';
import test from 'node:test';

const tracked = execFileSync('git', ['ls-files', '-s', '-z'], { encoding: 'utf8' })
  .split('\0')
  .filter(Boolean)
  .map((line) => {
    const [meta, path] = line.split('\t');
    return { mode: meta.split(' ')[0], path };
  })
  .filter(({ mode }) => mode === '100644' || mode === '100755');

function hasShebang(path) {
  const buf = Buffer.alloc(2);
  const fd = openSync(path, 'r');
  try {
    return readSync(fd, buf, 0, 2, 0) === 2 && buf.toString() === '#!';
  } finally {
    closeSync(fd);
  }
}

test('tracked scripts with a shebang are executable in Git (check-shebang-scripts-are-executable)', () => {
  const bad = tracked.filter(({ mode, path }) => mode !== '100755' && hasShebang(path)).map(({ path }) => path);
  assert.deepEqual(bad, [], `git update-index --chmod=+x ${bad.join(' ')}`);
});
