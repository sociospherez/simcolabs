import directory from '../../../data/gias-south-hampshire.json' with { type: 'json' };

export const metadata = directory.metadata;
export const schools = directory.records;
export const localities = [
  { name: 'Southampton', lat: 50.9097, lng: -1.4044 },
  { name: 'Eastleigh', lat: 50.9672, lng: -1.354 },
  { name: 'Fareham', lat: 50.8548, lng: -1.1793 },
  { name: 'Gosport', lat: 50.795, lng: -1.129 },
  { name: 'Portsmouth', lat: 50.8198, lng: -1.088 },
  { name: 'Havant', lat: 50.851, lng: -0.981 },
  { name: 'New Forest', lat: 50.874, lng: -1.576 },
];
export const types = [...new Set(schools.map(s => s.type))].sort();
export const needs = [...new Set(schools.flatMap(s => s.needs))].sort();
export const hasLocation = s => Number.isFinite(s.lat) && Number.isFinite(s.lng);
export const ageText = s => s.minAge === null || s.maxAge === null ? 'Age range not recorded' : `Ages ${s.minAge}–${s.maxAge}`;
export const distanceText = s => s.distance === null ? 'Distance unavailable' : `${s.distance.toFixed(1)} miles`;
export const recorded = value => value === null || value === undefined || value === '' ? 'Not recorded' : value;
export function distanceMiles(a, b) {
  const rad = n => n * Math.PI / 180;
  const dlat = rad(b.lat - a.lat), dlng = rad(b.lng - a.lng);
  const h = Math.sin(dlat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dlng / 2) ** 2;
  return 3958.8 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}
export function discover(records, filters, origin) {
  return records.map(s => ({ ...s, distance: hasLocation(s) ? distanceMiles(origin, s) : null })).filter(s =>
    (!filters.query || `${s.name} ${s.id} ${s.postcode || ''} ${s.locality} ${s.type} ${s.needs.join(' ')}`.toLowerCase().includes(filters.query.toLowerCase().trim())) &&
    (!filters.type || s.type === filters.type) && (!filters.need || s.needs.includes(filters.need)) &&
    (!filters.locality || s.locality === filters.locality) &&
    (filters.age === '' || filters.age === undefined || (s.minAge !== null && s.maxAge !== null && +filters.age >= s.minAge && +filters.age <= s.maxAge)) &&
    (!filters.radius || (s.distance !== null && s.distance <= +filters.radius)) &&
    (!filters.evidence || (filters.evidence === 'send' && s.sendRecorded) ||
      (filters.evidence === 'missing-sen' && s.needs.length === 0) ||
      (filters.evidence === 'enrichment' && s.enrichmentNeeded.length > 0))
  ).sort((a, b) => (a.distance ?? Infinity) - (b.distance ?? Infinity) || a.name.localeCompare(b.name));
}
// Screen-space grouping keeps dense school locations selectable without dropping records.
export function clusterPoints(points, cellSize = 42) {
  const buckets = new Map();
  for (const point of points) {
    const key = `${Math.floor(point.x / cellSize)}:${Math.floor(point.y / cellSize)}`;
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key).push(point);
  }
  const groups = [...buckets.values()].map(members => ({
    members, x: members.reduce((sum, p) => sum + p.x, 0) / members.length,
    y: members.reduce((sum, p) => sum + p.y, 0) / members.length,
  }));
  // Neighbouring cell centroids can still overlap. Merge until each group is clear.
  let merged = true;
  while (merged) {
    merged = false;
    outer: for (let i = 0; i < groups.length; i++) {
      for (let j = i + 1; j < groups.length; j++) {
        if (Math.hypot(groups[i].x - groups[j].x, groups[i].y - groups[j].y) < cellSize + 8) {
          const a = groups[i], b = groups[j], count = a.members.length + b.members.length;
          a.x = (a.x * a.members.length + b.x * b.members.length) / count;
          a.y = (a.y * a.members.length + b.y * b.members.length) / count;
          a.members.push(...b.members); groups.splice(j, 1); merged = true;
          break outer;
        }
      }
    }
  }
  return groups;
}
export function project(lat, lng, zoom) {
  const size = 256 * 2 ** zoom;
  const sine = Math.sin(lat * Math.PI / 180);
  return { x: (lng + 180) / 360 * size, y: (.5 - Math.log((1 + sine) / (1 - sine)) / (4 * Math.PI)) * size };
}
