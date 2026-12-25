import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSearchIndex, matchesDirectorySearch, searchSuggestions } from '../src/components/Projects/send-guard/directorySearch.js';
import { discover, localities, schools } from '../src/components/Projects/send-guard/provision.js';
const index = buildSearchIndex(schools, localities);

test('The empty search offers only the seven covered areas, not nationwide locations', () => {
  const options = searchSuggestions(index, '');
  assert.equal(options.length, 7);
  assert.ok(options.every(o => o.kind === 'area'));
  assert.deepEqual(options.map(o => o.label).sort(), localities.map(o => o.name).sort());
  assert.deepEqual(searchSuggestions(index, 'London'), []);
  assert.deepEqual(searchSuggestions(index, 'SW1A 1AA'), []);
});
test('School names and postcodes match case-insensitively with or without postcode spaces', () => {
  for (const query of ['so415qb', 'SO41 5QB', ' so41 5qb ']) {
    assert.equal(searchSuggestions(index, query)[0].kind, 'postcode');
    assert.equal(searchSuggestions(index, query)[0].label, 'SO41 5QB');
  }
  assert.ok(searchSuggestions(index, 'southlands').some(o => o.kind === 'school' && o.value === '116564'));
  assert.ok(searchSuggestions(index, 'alls well').some(o => o.value === '151336'));
  assert.ok(searchSuggestions(index, '116565').some(o => o.value === '116565'));
  assert.ok(searchSuggestions(index, 'SO').length <= 8);
});
test('Duplicate school postcodes share one suggestion; selecting it retains all matching settings', () => {
  const options = index.filter(o => o.kind === 'postcode' && o.label === 'SO45 5TD');
  assert.equal(options.length, 1);
  const matching = schools.filter(s => matchesDirectorySearch(s, options[0].label, options[0]));
  assert.ok(matching.some(s => s.urn === '149863'));
  assert.ok(matching.some(s => s.urn === '150911'));
  assert.equal(matching.length, schools.filter(s => s.postcode === 'SO45 5TD').length);
});
test('School choice uses its exact URN; an area choice uses the actual district', () => {
  const school = index.find(o => o.kind === 'school' && o.value === '116564');
  assert.deepEqual(schools.filter(s => matchesDirectorySearch(s, school.label, school)).map(s => s.urn), ['116564']);
  const area = index.find(o => o.kind === 'area' && o.value === 'Havant');
  assert.equal(schools.filter(s => matchesDirectorySearch(s, area.label, area)).length, 48);
  const filtered = discover(schools, { query: school.label, searchChoice: school, locality: 'Havant' }, localities[0]);
  assert.equal(filtered.length, 0); // Suggestions do not silently discard other filters.
});
