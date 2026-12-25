import test from 'node:test';
import assert from 'node:assert/strict';
import research from '../src/data/send-school-enrichment.json' with { type: 'json' };
import directory from '../src/data/gias-south-hampshire.json' with { type: 'json' };
import { discover, enrichRecords, localities, needValues, schools } from '../src/components/Projects/send-guard/provision.js';
const filters = { query: '', need: '', needSource: 'all', type: '', age: '', radius: '', locality: '', evidence: '' };

test('First batch covers all 18 independent specialist URNs with reviewed or pending status', () => {
  const expected = directory.records.filter(r => r.type === 'Other independent special school').map(r => r.urn).sort();
  assert.deepEqual(research.records.map(r => r.urn).sort(), expected);
  assert.equal(new Set(research.records.map(r => r.urn)).size, 18);
  assert.equal(research.records.filter(r => r.reviewStatus === 'website-reviewed').length, 17);
  assert.equal(research.records.filter(r => r.reviewStatus === 'pending-source-access').length, 1);
  assert.equal(research.records.reduce((n, r) => n + r.claims.length, 0), 40);
});
test('Every active claim has a readable first-party source, checked date and school-reported label', () => {
  const hosts = new Set(['www.cambiangroup.com', 'www.aspris.com', 'www.serendipity-education.com',
    'www.acornjubileeschool.co.uk', 'www.fairways.co', 'newforestschool.co.uk', 'www.kingsgateschool.co.uk',
    'www.yarrowheights.com', 'www.dibdenparkschool.co.uk', 'www.lightyearseducation.co.uk',
    'www.newavenueschool.co.uk', 'www.bowerlodgeschool.co.uk', 'www.allswellschool.co.uk', 'mindsenseability.co.uk']);
  const ids = new Set();
  for (const r of research.records) {
    assert.ok(r.identityNote.length > 20);
    assert.match(r.reviewedOn, /^\d{4}-\d{2}-\d{2}$/);
    for (const c of r.claims) {
      assert.ok(!ids.has(c.id)); ids.add(c.id);
      const source = r.sources.find(s => s.id === c.sourceId);
      assert.ok(source); assert.equal(source.access, 'page-content-read');
      assert.equal(new URL(source.url).protocol, 'https:');
      assert.ok(hosts.has(new URL(source.url).hostname));
      assert.equal(c.checkedOn, source.checkedOn); assert.equal(c.checkedOn, r.reviewedOn);
      assert.equal(c.evidenceType, 'school-reported'); assert.ok(source.locator.length > 1);
      if (c.kind !== 'needs') assert.equal(c.needTags.length, 0);
    }
  }
});
test('GIAS source remains unchanged and refresh-safe URN joins do not mutate it', () => {
  const before = JSON.stringify(directory.records);
  const merged = enrichRecords(directory.records, research.records);
  assert.equal(JSON.stringify(directory.records), before);
  for (const raw of directory.records) {
    const value = merged.find(r => r.urn === raw.urn);
    for (const key of Object.keys(raw)) assert.deepEqual(value[key], raw[key]);
  }
  assert.equal(merged.filter(r => r.needs.length).length, 79);
  assert.equal(merged.filter(r => r.schoolNeeds.length).length, 17);
  assert.equal(merged.filter(r => needValues(r).length).length, 96);
});
test('Blocked sources or invalid source references cannot add searchable claims', () => {
  const original = directory.records.find(r => r.urn === '152180');
  const malicious = { urn: original.urn, reviewStatus: 'pending-source-access', sources: [{ id: 'blocked', access: 'blocked' }],
    claims: [{ kind: 'needs', sourceId: 'blocked', needTags: ['ASD - Autistic Spectrum Disorder'] }] };
  assert.deepEqual(enrichRecords([original], [malicious])[0].schoolNeeds, []);
  malicious.reviewStatus = 'website-reviewed';
  assert.deepEqual(enrichRecords([original], [malicious])[0].schoolNeeds, []);
  const pending = schools.find(r => r.urn === '152180');
  assert.equal(pending.schoolClaims.length, 0); assert.equal(pending.schoolNeeds.length, 0);
});
test('Evidence-source filters include researched schools without claiming GIAS updated', () => {
  assert.equal(discover(schools, { ...filters, needSource: 'website' }, localities[0]).length, 17);
  assert.equal(discover(schools, { ...filters, needSource: 'gias' }, localities[0]).length, 79);
  const autism = { ...filters, query: '116565', need: 'ASD - Autistic Spectrum Disorder' };
  assert.equal(discover(schools, autism, localities[0]).length, 1);
  assert.equal(discover(schools, { ...autism, needSource: 'gias' }, localities[0]).length, 0);
  assert.equal(discover(schools, { ...filters, evidence: 'missing-any' }, localities[0]).length, 317);
  assert.equal(discover(schools, { ...filters, evidence: 'missing-sen' }, localities[0]).length, 334);
  assert.equal(discover(schools, { ...filters, evidence: 'pending' }, localities[0]).length, 1);
});
test('Age, location and campus conflicts remain explicit without inferred replacement facts', () => {
  assert.equal(schools.find(r => r.urn === '116564').maxAge, 18);
  assert.ok(schools.find(r => r.urn === '116564').schoolReview.reviewNotes.some(n => n.includes('7–16')));
  assert.equal(schools.find(r => r.urn === '152356').lat, null);
  assert.ok(schools.find(r => r.urn === '152356').schoolReview.reviewNotes.some(n => n.includes('Sowley')));
  assert.ok(!schools.find(r => r.urn === '135240').schoolNeeds.includes('ASD - Autistic Spectrum Disorder'));
});
