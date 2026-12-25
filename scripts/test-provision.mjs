import test from 'node:test';
import assert from 'node:assert/strict';
import { ageText, clusterPoints, discover, distanceMiles, hasLocation, metadata, schools, localities, project, recorded } from '../src/components/Projects/send-guard/provision.js';
const empty = { query: '', type: '', need: '', age: '', locality: '', radius: '' };
test('Distance calculation agrees with known Southampton–Portsmouth separation', () => {
  assert.equal(distanceMiles(localities[0], localities[0]), 0);
  assert.ok(Math.abs(distanceMiles(localities[0], localities[4]) - 15.14) < .2);
  assert.equal(distanceMiles(localities[0], localities[4]), distanceMiles(localities[4], localities[0]));
});
test('Combined filters include age and distance boundaries and sort nearest first', () => {
  const origin = { lat: 50.9, lng: -1.4 };
  const records = [
    { id: 'far', name: 'Far', locality: 'A', type: 'Mainstream', needs: ['Autism'], minAge: 4, maxAge: 16, lat: 51.2, lng: -1.4 },
    { id: 'near', name: 'Near', locality: 'A', type: 'Mainstream', needs: ['Autism'], minAge: 4, maxAge: 16, ...origin },
  ];
  assert.deepEqual(discover(records, { ...empty, radius: '5', age: '16', need: 'Autism', type: 'Mainstream', locality: 'A' }, origin).map(s => s.id), ['near']);
  assert.equal(discover(records, { ...empty, age: '17' }, origin).length, 0);
  assert.deepEqual(discover(records, empty, origin).map(s => s.id), ['near', 'far']);
  assert.equal(discover(records, { ...empty, query: ' NEAR ' }, origin).length, 1);
});
test('Government records retain source identity, missing values and regional totals', () => {
  assert.equal(schools.length, 413); assert.equal(new Set(schools.map(s => s.id)).size, 413);
  assert.equal(metadata.snapshotDate, '2026-12-24');
  assert.equal(schools.filter(hasLocation).length, 412);
  assert.equal(schools.filter(s => s.needs.length).length, 79);
  assert.equal(schools.filter(s => s.sendRecorded).length, 109);
  assert.equal(schools.filter(s => s.enrichmentNeeded.length).length, 337);
  assert.equal(Object.values(metadata.counts.byLocality).reduce((a, b) => a + b), schools.length);
  schools.forEach(s => {
    assert.equal(s.id, s.urn); assert.ok(!s.name.includes('(demo)'));
    assert.ok(['Open', 'Open, but proposed to close'].includes(s.openingStatus));
    assert.ok(s.sourceUrl.endsWith(s.urn));
    if (s.minAge !== null && s.maxAge !== null) assert.ok(s.minAge <= s.maxAge);
    if (hasLocation(s)) { assert.ok(s.lat > 50 && s.lat < 52); assert.ok(s.lng > -2 && s.lng < 0); }
    if (s.website) assert.ok(/^https?:\/\//.test(s.website));
  });
  const independent = schools.filter(s => s.type === 'Other independent special school');
  assert.equal(independent.length, 18);
  assert.ok(independent.every(s => s.needs.length === 0 && s.sendRecorded));
  assert.ok(project(51, -1, 10).y < project(50, -1, 10).y);
  assert.ok(project(51, 0, 10).x > project(51, -1, 10).x);
});
test('Unknown coordinates and ages are retained, never treated as zero', () => {
  const unlocated = schools.find(s => !hasLocation(s));
  assert.equal(unlocated.urn, '152356');
  assert.equal(discover([unlocated], empty, localities[0])[0].distance, null);
  assert.equal(discover([unlocated], { ...empty, radius: '20' }, localities[0]).length, 0);
  const ageUnknown = { ...schools[0], minAge: null, maxAge: null };
  assert.equal(discover([ageUnknown], { ...empty, age: '0' }, localities[0]).length, 0);
  assert.equal(ageText(ageUnknown), 'Age range not recorded');
  assert.equal(recorded(0), 0); assert.equal(recorded(null), 'Not recorded');
});
test('Enrichment and SEN filters distinguish missing evidence from lack of support', () => {
  const without = discover(schools, { ...empty, evidence: 'missing-sen' }, localities[0]);
  assert.equal(without.length, 334);
  assert.ok(without.some(s => s.type === 'Other independent special school'));
  assert.equal(discover(schools, { ...empty, query: '152356' }, localities[0]).length, 1);
  assert.equal(discover(schools, { ...empty, locality: 'Havant' }, localities[0]).length, 48);
});
test('Map grouping retains every supplied record including coincident locations', () => {
  const points = [{ x: 100, y: 100, id: 1 }, { x: 101, y: 100, id: 2 }, { x: 400, y: 300, id: 3 }];
  const clusters = clusterPoints(points);
  assert.equal(clusters.length, 2);
  assert.deepEqual(clusters.flatMap(c => c.members.map(p => p.id)), [1, 2, 3]);
  assert.equal(clusters[0].x, 100.5);
});
