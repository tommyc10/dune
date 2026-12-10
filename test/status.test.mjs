// dune status works from any folder once dune has run somewhere.
import test from 'node:test';
import assert from 'node:assert/strict';
import { dune, makeRepo, ok, startRun, tmp } from './helpers.mjs';

test("status outside a repository lists every repository's open runs; inside, only its own", () => {
  const a = makeRepo({ name: 'alpha' });
  const b = makeRepo({ name: 'beta' });
  const ra = startRun(a.repo);
  const rb = startRun(b.repo);
  const outside = ok(dune(tmp(), ['status']));
  assert.match(outside, new RegExp(`${a.repo}\\n${ra.id}`));
  assert.match(outside, new RegExp(`${b.repo}\\n${rb.id}`));
  const inside = ok(dune(a.repo, ['status']));
  assert.match(inside, new RegExp(ra.id));
  assert.doesNotMatch(inside, /beta/);
});
