import { useState } from 'react';
import { Link } from 'react-router-dom';
import ProvisionMap from './ProvisionMap';
import WebsiteEvidence, { checkedDate } from './WebsiteEvidence';
import EvidenceLabel, { EvidenceIcon } from './EvidenceLabel';
import DirectorySearch from './SearchBox.jsx';
import { buildSearchIndex } from './directorySearch.js';
import { ageText, discover, distanceText, hasLocation, localities, metadata, needs, recorded, schools, types } from './provision';
import './explorer.css';

const initialFilters = { query: '', searchChoice: null, type: '', need: '', needSource: 'all', age: '', locality: '', radius: '', evidence: '' };
const searchIndex = buildSearchIndex(schools, localities);
const PAGE_SIZE = 20;
const listText = values => values.length ? values.join(' · ') : <EvidenceLabel kind="missing" />;
const SourceValue = ({ value }) => value === null || value === undefined || value === '' ? <EvidenceLabel kind="missing" /> : value;
const snapshotLabel = new Date(`${metadata.snapshotDate}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const ExternalLink = ({ href, children }) => <a href={href} target="_blank" rel="noreferrer">{children} ↗</a>;

export default function SendGuardPage() {
  const [filters, setFilters] = useState(initialFilters);
  const [originName, setOriginName] = useState('Southampton');
  const [selected, setSelected] = useState(null);
  const [comparison, setComparison] = useState([]);
  const [page, setPage] = useState(1);
  const origin = localities.find(l => l.name === originName);
  const results = discover(schools, filters, origin);
  const directoryCount = filters.query.trim() ? discover(schools, { ...initialFilters, query: filters.query, searchChoice: filters.searchChoice }, origin).length : schools.length;
  const detail = results.find(s => s.id === selected);
  const compared = discover(schools.filter(s => comparison.includes(s.id)), initialFilters, origin);
  const pageCount = Math.max(1, Math.ceil(results.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const pageRecords = results.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const mapped = results.filter(hasLocation).length;
  const missingSen = results.filter(s => !s.needs.length).length;
  const withWebsite = results.filter(s => s.schoolClaims.length).length;
  const update = (key, value) => {
    setFilters(f => ({ ...f, [key]: value,
      ...(key === 'query' ? { searchChoice: null } : {}),
      ...(key === 'locality' && f.searchChoice?.kind === 'area' && value !== f.searchChoice.value ? { query: '', searchChoice: null } : {}),
    })); setSelected(null); setPage(1);
  };
  const chooseSearch = option => {
    setFilters(f => ({ ...f, query: option.label, searchChoice: { kind: option.kind, value: option.value }, ...(option.kind === 'area' ? { locality: option.value } : {}) }));
    setSelected(null); setPage(1);
  };
  const clearOtherFilters = () => {
    setFilters({ ...initialFilters, query: filters.query, searchChoice: filters.searchChoice, locality: filters.searchChoice?.kind === 'area' ? filters.searchChoice.value : '' });
    setSelected(null); setPage(1);
  };
  const reset = () => { setFilters(initialFilters); setSelected(null); setPage(1); setOriginName('Southampton'); };
  const toggle = id => setComparison(c => c.includes(id) ? c.filter(x => x !== id) : c.length < 3 ? [...c, id] : c);
  const select = id => {
    setSelected(id);
    const index = results.findIndex(s => s.id === id);
    if (index >= 0) setPage(Math.floor(index / PAGE_SIZE) + 1);
    requestAnimationFrame(() => document.getElementById('sg-detail')?.focus({ preventScroll: true }));
  };
  const selectFilter = (label, key, options) => <label>{label}
    <select aria-label={label} value={filters[key]} onChange={e => update(key, e.target.value)}>
      <option value="">All {label.toLowerCase()}</option>{options.map(value => <option key={value}>{value}</option>)}
    </select>
  </label>;
  const compareButton = s => <button aria-pressed={comparison.includes(s.id)} disabled={!comparison.includes(s.id) && comparison.length === 3} onClick={() => toggle(s.id)}>{comparison.includes(s.id) ? 'Remove' : 'Compare'}</button>;

  return <div className="sg-explorer">
    <header className="sg-hero">
      <Link to="/projects/ai-for-send">← AI for SEND</Link>
      <p className="sg-kicker">SEND Guard · Provision Explorer</p>
      <h1>Explore provision.<br /><span className="theme-hero-gradient">Build a clearer local picture.</span></h1>
      <p className="sg-coverage">Coverage: Southampton, Portsmouth, Eastleigh, Fareham, Gosport, Havant and New Forest.</p>
    </header>
    <aside className="sg-notice" aria-label="Directory legend">
      <h2><EvidenceIcon /> How to read this directory</h2>
      <p className="sg-muted">{schools.length} settings · GIAS snapshot {snapshotLabel}</p>
      <dl className="sg-legend">
        <div><dt><EvidenceLabel kind="gias" /></dt><dd>Information from the government school directory.</dd></div>
        <div><dt><EvidenceLabel kind="school" /></dt><dd>Information published by the school or its operator.</dd></div>
        <div><dt><EvidenceLabel kind="missing" /></dt><dd>The source has no information for this field. Support may still be available.</dd></div>
        <div><dt><EvidenceLabel kind="pending" /></dt><dd>The website could not yet be reviewed.</dd></div>
        <div><dt><EvidenceLabel kind="caution" /></dt><dd>A difference between sources or another point needs confirmation.</dd></div>
      </dl>
      <p className="sg-guidance-line"><EvidenceIcon /> Check current provision and admissions with the setting and local authority.</p>
      <details className="sg-info-panel">
        <summary><EvidenceIcon /> About the sources and dates</summary>
        <div><p>GIAS is the Department for Education’s Get Information About Schools directory. The snapshot includes active schools, colleges and other education settings in the seven areas listed above.</p><p>School-website information has its own checked date. Neither source confirms that a setting is suitable for a particular child or has places available. This directory is not a live availability service.</p><p>“Not recorded” describes missing information; it does not mean “no support”.</p></div>
      </details>
    </aside>
    <section className="sg-summary" aria-label="Directory coverage">
      <div><strong>{results.length}</strong><span>matching records</span></div>
      <div><strong>{mapped}</strong><span>with map locations</span></div>
      <div><strong>{results.length - missingSen}</strong><span>with GIAS SEN categories</span></div>
      <div><strong>{withWebsite}</strong><span>with school-website SEND details</span></div>
    </section>

    <section className="sg-panel" aria-label="Discovery filters">
      <div className="sg-row"><h2>Find possibilities nearby</h2><button onClick={reset}>Reset filters</button></div>
      <div className="sg-filters">
        <DirectorySearch value={filters.query} index={searchIndex} onChange={value => update('query', value)} onChoose={chooseSearch} directoryCount={directoryCount} resultCount={results.length} onClearOtherFilters={clearOtherFilters} />
        <label>Search centre<select aria-label="Search centre" value={originName} onChange={e => { setOriginName(e.target.value); setPage(1); }}>{localities.map(l => <option key={l.name}>{l.name}</option>)}</select></label>
        <label>Distance<select aria-label="Distance" value={filters.radius} onChange={e => update('radius', e.target.value)}><option value="">Whole study area</option>{[5, 10, 20].map(n => <option key={n} value={n}>Within {n} miles</option>)}</select></label>
        {selectFilter('Institution type', 'type', types)}
        {selectFilter('SEND area', 'need', needs)}
        <label>SEND evidence source<select aria-label="SEND evidence source" value={filters.needSource} onChange={e => update('needSource', e.target.value)}>
          <option value="all">GIAS and school websites</option><option value="gias">GIAS categories only</option><option value="website">School-reported areas only</option>
        </select></label>
        {selectFilter('District', 'locality', localities.map(l => l.name))}
        <label>Young person’s age<select aria-label="Young person’s age" value={filters.age} onChange={e => update('age', e.target.value)}><option value="">Any age</option>{Array.from({ length: 26 }, (_, i) => <option key={i} value={i}>{i} years</option>)}</select></label>
        <label>Data view<select aria-label="Data view" value={filters.evidence} onChange={e => update('evidence', e.target.value)}>
          <option value="">All establishment records</option>
          <option value="send">Recorded SEND indicators</option>
          <option value="missing-sen">GIAS SEN categories not recorded</option>
          <option value="missing-any">No SEND categories in either source</option>
          <option value="website">School-website details added</option>
          <option value="pending">School-website review pending</option>
          <option value="enrichment">Missing core information</option>
        </select></label>
      </div>
      <details className="sg-info-panel sg-filter-help">
        <summary><EvidenceIcon /> How the filters work</summary>
        <div>
          <p><strong>Distance:</strong> straight-line miles from the selected town centre, not travel distance. Settings without coordinates are left out when a distance is selected.</p>
          <p><strong>Age:</strong> uses the GIAS age range. Settings with an unknown age range are left out when an age is selected. Check details where a school’s website gives a different range.</p>
          <p><strong>SEND evidence:</strong> choose GIAS, school-reported areas or both. Missing information can prevent a relevant setting appearing in a SEND search.</p>
          <p><strong>Recorded SEND indicators:</strong> a specialist school type, a recorded SEN category, special classes, an SEN unit or resourced provision. These are discovery clues, not a recommendation for an individual child.</p>
        </div>
      </details>
    </section>

    <div className="sg-discovery">
      <div>
        <ProvisionMap records={results} origin={origin} selected={selected} onSelect={select} />
        <section className="sg-panel sg-detail" id="sg-detail" tabIndex={-1} aria-label="Institution detail">
          {detail ? <>
            <div className="sg-row"><EvidenceLabel kind="gias">GIAS record · URN {detail.urn}</EvidenceLabel><button onClick={() => setSelected(null)}>Close detail</button></div>
            <h2>{detail.name}</h2>
            <p>{detail.type} · {detail.locality} · {ageText(detail)}</p>
            <p>{detail.openingStatus} in this snapshot · {distanceText(detail)}</p>
            <p>{detail.address}</p>
            <div className="sg-tags"><ExternalLink href={detail.sourceUrl}>Official GIAS record</ExternalLink>{detail.schoolClaims.length ? <ExternalLink href={detail.schoolReview.websiteUrl}>Reviewed setting website</ExternalLink> : detail.website && <ExternalLink href={detail.website}>Setting website</ExternalLink>}</div>
            <h3>GIAS SEN categories</h3>{detail.needs.length ? <p>{listText(detail.needs)}</p> : <><EvidenceLabel kind="missing" /><p className="sg-muted">GIAS has no SEN categories for this setting. Check its school-reported details below.</p></>}
            <WebsiteEvidence record={detail} />
            <h3>GIAS recorded provision</h3>
            <dl className="sg-facts">
              <dt>Special classes</dt><dd><SourceValue value={detail.specialClasses} /></dd>
              <dt>Resourced provision / SEN unit</dt><dd><SourceValue value={detail.resourcedProvision} /></dd>
              <dt>Resourced provision capacity</dt><dd><SourceValue value={detail.resourcedCapacity} /></dd>
              <dt>SEN unit capacity</dt><dd><SourceValue value={detail.senUnitCapacity} /></dd>
              <dt>Total establishment capacity</dt><dd><SourceValue value={detail.schoolCapacity} /></dd>
              <dt>Section 41 approval</dt><dd><SourceValue value={detail.section41} /></dd>
              <dt>Phase</dt><dd><SourceValue value={detail.phase} /></dd>
              <dt>Local authority</dt><dd><SourceValue value={detail.localAuthority} /></dd>
              <dt>Ward</dt><dd><SourceValue value={detail.ward} /></dd>
              <dt>Boarding</dt><dd><SourceValue value={detail.boarding} /></dd>
            </dl>
            <p className="sg-muted">Capacity fields are recorded totals, not available places. “No Special Classes” does not mean no SEN support.</p>
            <h3>Information to confirm</h3>
            <p>{detail.remainingEnrichment.length ? detail.remainingEnrichment.join(' · ') : 'Core directory gaps have supporting website evidence or GIAS values; provision still needs individual confirmation.'}</p>
            <p>Current vacancies, inspection findings and suitability still need separate checks. Website-reported support does not establish what will be offered to an individual.</p>
            <h3>Questions to take forward</h3>
            <ul><li>How is support tailored to this young person’s needs?</li><li>What specialist staff and therapies are available?</li><li>What are the consultation, transition and transport arrangements?</li></ul>
            <p className="sg-muted">Source: {metadata.source}. Snapshot {snapshotLabel}. GIAS record last changed: {recorded(detail.lastChanged)}. A record change does not verify every field.</p>
            <button disabled={!comparison.includes(detail.id) && comparison.length === 3} onClick={() => toggle(detail.id)}>{comparison.includes(detail.id) ? 'Remove from comparison' : 'Add to comparison'}</button>
          </> : <><h2>Look closer at a setting</h2><p>Select a map pin or “View details” to see official directory fields, source links and information still to complete.</p></>}
        </section>
      </div>

      <section className="sg-panel sg-results" aria-label="Institution results">
        <div className="sg-row"><h2>Discover settings</h2><span role="status" aria-live="polite">{results.length} results</span></div>
        <p className="sg-muted">Nearest first. Records without coordinates appear last.</p>
        {results.length === 0 && <div className="sg-empty"><h3>No records match</h3><p>Try widening the distance or removing a filter. Incomplete SEN data means an empty result does not establish a provision gap.</p><button onClick={reset}>Clear filters</button></div>}
        {pageRecords.map((s, i) => <article key={s.id} className={`sg-result ${selected === s.id ? 'is-selected' : ''}`}>
          <EvidenceLabel kind="gias">{(currentPage - 1) * PAGE_SIZE + i + 1} · GIAS record</EvidenceLabel>
          <h3>{s.name}</h3><p>{s.type}</p>
          <p className="sg-muted">{s.locality} · {ageText(s)} · {distanceText(s)}</p>
          <p className="sg-muted">URN {s.urn} · {s.postcode}</p>
          {s.needs.length ? <><p className="sg-muted">GIAS categories</p><div className="sg-tags">{s.needs.map(n => <span key={n}>{n}</span>)}</div></> : <p><EvidenceLabel kind="missing">Not recorded · GIAS SEN categories</EvidenceLabel></p>}
          {!!s.schoolNeeds.length && <><p><EvidenceLabel kind="school" /></p><p className="sg-muted">SEND areas · checked {checkedDate(s.schoolReview.reviewedOn)}</p><div className="sg-tags sg-school-tags">{s.schoolNeeds.map(n => <span key={n}>{n}</span>)}</div></>}
          {s.schoolReview?.reviewStatus === 'pending-source-access' && <p><EvidenceLabel kind="pending" /></p>}
          {!!s.schoolReview?.reviewNotes.length && <p><EvidenceLabel kind="caution" /></p>}
          <div className="sg-row"><button onClick={() => select(s.id)}>View details</button>{compareButton(s)}</div>
        </article>)}
        {results.length > 0 && <nav className="sg-row sg-pagination" aria-label="Result pages">
          <button disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}>Previous results</button>
          <span>Page {currentPage} of {pageCount}</span>
          <button disabled={currentPage === pageCount} onClick={() => setPage(currentPage + 1)}>Next results</button>
        </nav>}
      </section>
    </div>

    <section className="sg-panel" aria-label="Comparison board">
      <div className="sg-row"><h2>Comparison board · {comparison.length}/3</h2><button disabled={!comparison.length} onClick={() => setComparison([])}>Clear comparison</button></div>
      <p className="sg-muted">Choose up to three settings. Selections remain when filters or result pages change. Recorded fields describe the snapshot without ranking suitability.</p>
      {compared.length ? <div className="sg-table-wrap"><table><caption className="sr-only">Government directory institution comparison</caption>
        <thead><tr><th scope="col">Attribute</th>{compared.map(s => <th scope="col" key={s.id}>{s.name}<button aria-label={`Remove ${s.name} from comparison`} onClick={() => toggle(s.id)}>Remove</button></th>)}</tr></thead>
        <tbody>{[
          ['URN', s => s.urn], ['Type', s => s.type], ['District', s => s.locality], ['Age range', ageText],
          ['Distance', distanceText], ['GIAS SEN categories', s => listText(s.needs)],
          ['School-reported SEND areas', s => s.schoolNeeds.length ? listText(s.schoolNeeds) : s.schoolReview?.reviewStatus === 'pending-source-access' ? <EvidenceLabel kind="pending" /> : <EvidenceLabel kind="missing">Not recorded · not yet reviewed</EvidenceLabel>],
          ['Website checked', s => s.schoolReview ? checkedDate(s.schoolReview.reviewedOn) : 'Not yet researched'],
          ['Source caveats', s => s.schoolReview?.reviewNotes.length ? s.schoolReview.reviewNotes.join(' ') : s.schoolClaims.length ? 'No caveats identified in website review' : 'Not yet reviewed'],
          ['GIAS recorded provision', s => listText(s.support)], ['GIAS source gaps', s => s.enrichmentNeeded.length ? listText(s.enrichmentNeeded) : 'No core gaps recorded'],
          ['Remaining core gaps', s => s.remainingEnrichment.length ? listText(s.remainingEnrichment) : 'Core fields have GIAS or school-website evidence'],
          ['Record last changed', s => recorded(s.lastChanged)],
        ].map(([label, value]) => <tr key={label}><th scope="row">{label}</th>{compared.map(s => <td key={s.id}>{value(s)}</td>)}</tr>)}
          <tr><th scope="row">Source · {snapshotLabel}</th>{compared.map(s => <td key={s.id}><ExternalLink href={s.sourceUrl}>GIAS record</ExternalLink></td>)}</tr>
          <tr><th scope="row">Website SEND evidence</th>{compared.map(s => <td key={s.id}>{s.schoolClaims.length ? [...new Set(s.schoolClaims.filter(c => c.kind === 'needs').map(c => c.sourceId))].map(id => { const source = s.schoolReview.sources.find(source => source.id === id); return <p key={id}><ExternalLink href={source.url}>{source.title}</ExternalLink></p>; }) : 'No reviewed website claims'}</td>)}</tr>
        </tbody>
      </table></div> : <p>Select “Compare” on a result to start your board.</p>}
    </section>

    <section className="sg-panel" aria-label="Locality insights">
      <h2>Locality insights</h2><p className="sg-muted">Counts reflect {results.length} filtered establishment records in this snapshot, not SEND capacity, quality or placement availability.</p>
      <div className="sg-insights">{localities.map(l => {
        const records = results.filter(s => s.locality === l.name);
        const withSen = records.filter(s => s.needs.length).length;
        const website = records.filter(s => s.schoolClaims.length).length;
        return <article key={l.name}><h3>{l.name}</h3><strong>{records.length} establishments</strong><p>{new Set(records.map(s => s.type)).size} institution types</p><p>{withSen} with GIAS SEN categories<br />{website} with school-website SEND details<br />{records.filter(s => !s.needs.length && !s.schoolNeeds.length).length} with no categories in either source</p><button onClick={() => update('locality', l.name)}>Explore {l.name}</button></article>;
      })}</div>
    </section>
    <footer className="sg-panel">
      <h2>Sources and coverage</h2>
      <p>Browse active schools, colleges and other education settings across the seven areas listed above. Institution types follow the government directory.</p>
      <p>SEN categories are incomplete, particularly for independent schools. <ExternalLink href={metadata.senNoticeUrl}>GIAS explanation of SEN data changes</ExternalLink></p>
      <div className="sg-tags"><ExternalLink href="https://www.hants.gov.uk/educationandlearning/send">Hampshire SEND information</ExternalLink><ExternalLink href={metadata.sourceUrl}>DfE school directory</ExternalLink></div>
      <p className="sg-muted">GIAS snapshot: {snapshotLabel}. School-website checked dates appear beside the information they support.</p>
    </footer>
  </div>;
}
