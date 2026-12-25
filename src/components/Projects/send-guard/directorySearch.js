export const normaliseSearch = value => String(value || '').normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[’']/g, '').replace(/\s+/g, ' ').trim();
export const normalisePostcode = value => normaliseSearch(value).replace(/\s/g, '');

export function matchesDirectorySearch(record, query, choice, needSource = 'all') {
  if (choice?.kind === 'school') return record.id === choice.value;
  if (choice?.kind === 'postcode') return normalisePostcode(record.postcode) === normalisePostcode(choice.value);
  if (choice?.kind === 'area') return record.locality === choice.value;
  const term = normaliseSearch(query);
  if (!term) return true;
  const tags = needSource === 'gias' ? record.needs : needSource === 'website' ? record.schoolNeeds || [] : [...record.needs, ...(record.schoolNeeds || [])];
  return normaliseSearch([record.name, record.id, record.locality, record.type, ...tags].join(' ')).includes(term) ||
    normalisePostcode(record.postcode).includes(normalisePostcode(term));
}

export function buildSearchIndex(records, areas) {
  const entries = records.map(record => ({
    key: `school-${record.id}`, kind: 'school', label: record.name, value: record.id,
    detail: `School · ${record.postcode || 'Postcode not recorded'} · ${record.locality}`,
    search: normaliseSearch([record.name, record.id, record.postcode, record.type, ...record.needs, ...(record.schoolNeeds || [])].join(' ')),
  }));
  const postcodes = new Map();
  for (const record of records) {
    if (!record.postcode?.trim()) continue;
    const key = normalisePostcode(record.postcode);
    const entry = postcodes.get(key) || { label: record.postcode.trim().toUpperCase(), count: 0, districts: new Set() };
    entry.count++; entry.districts.add(record.locality); postcodes.set(key, entry);
  }
  for (const [key, entry] of postcodes) entries.push({
    key: `postcode-${key}`, kind: 'postcode', label: entry.label, value: entry.label,
    detail: `Postcode · ${entry.count} ${entry.count === 1 ? 'setting' : 'settings'} · ${[...entry.districts].join(', ')}`,
    search: key,
  });
  for (const area of areas) entries.push({
    key: `area-${area.name}`, kind: 'area', label: area.name, value: area.name,
    detail: `Covered area · ${records.filter(record => record.locality === area.name).length} settings`,
    search: normaliseSearch(area.name),
  });
  return entries;
}

export function searchSuggestions(index, query, limit = 8) {
  const term = normaliseSearch(query);
  if (!term) return index.filter(entry => entry.kind === 'area').slice(0, limit);
  const postcodeLike = /^[a-z]{1,2}\d/.test(term);
  return index.flatMap(entry => {
    const label = normaliseSearch(entry.label);
    const postcodeMatch = entry.kind === 'postcode' && normalisePostcode(label).includes(normalisePostcode(term));
    if (!entry.search.includes(term) && !label.includes(term) && !postcodeMatch) return [];
    let rank = label === term || (postcodeMatch && normalisePostcode(label) === normalisePostcode(term)) ? 0
      : label.startsWith(term) || postcodeMatch ? 1 : label.includes(term) ? 2 : 3;
    if ((postcodeLike && entry.kind === 'postcode') || (!postcodeLike && entry.kind === 'area')) rank -= 0.5;
    return [{ entry, rank }];
  }).sort((a, b) => a.rank - b.rank || a.entry.label.localeCompare(b.entry.label)).slice(0, limit).map(item => item.entry);
}
