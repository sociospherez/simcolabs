import { useState } from 'react';
import { Link } from 'react-router-dom';
import ProvisionMap from './ProvisionMap';
import WebsiteEvidence, { checkedDate } from './WebsiteEvidence';
import { ageText, discover, distanceText, hasLocation, localities, metadata, needs, recorded, schools, types } from './provision';
import './explorer.css';

const initialFilters = { query: '', type: '', need: '', needSource: 'all', age: '', locality: '', radius: '', evidence: '' };
const PAGE_SIZE = 20;
const listText = values => values.length ? values.join(' · ') : 'Not recorded in this extract';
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
  const detail = results.find(s => s.id === selected);
  const compared = discover(schools.filter(s => comparison.includes(s.id)), initialFilters, origin);
  const pageCount = Math.max(1, Math.ceil(results.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const pageRecords = results.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const mapped = results.filter(hasLocation).length;
  const missingSen = results.filter(s => !s.needs.length).length;
  const withWebsite = results.filter(s => s.schoolClaims.length).length;
  const update = (key, value) => { setFilters(f => ({ ...f, [key]: value })); setSelected(null); setPage(1); };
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
      <p className="sg-kicker">SEND Guard · GIAS directory · School-website evidence</p>
      <h1>Explore provision.<br /><span className="theme-hero-gradient">Build a clearer local picture.</span></h1>
      <p>Explore real education establishments around South Hampshire. Start with official records, see what is known and identify the information still needed.</p>
    </header>
    <aside className="sg-notice">
      <strong>{schools.length} GIAS establishment records · snapshot {snapshotLabel}.</strong>{' '}
      The GIAS directory is supplemented with separately labelled school-website research, not a live feed or a verified assessment of SEND suitability.
      All active establishment types in the seven study districts are included, including colleges and other settings.
      Missing SEND details mean “not recorded”, not “no support”. Check current provision and admissions with the setting and local authority.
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
        <label>Search<input aria-label="Search" type="search" placeholder="Name, postcode, URN or support area" value={filters.query} onChange={e => update('query', e.target.value)} /></label>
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
          <option value="enrichment">Records needing enrichment</option>
        </select></label>
      </div>
      <p className="sg-muted">Distances are straight-line miles from the selected town centre. Distance filters exclude records without coordinates; age filters use GIAS ages and exclude unknown ranges. SEND filters use the chosen evidence source. School-reported areas are labelled separately and are not government categories.</p>
      <p className="sg-muted">“Recorded SEND indicators” includes a special establishment type, recorded SEN categories, special classes, SEN units or resourced provision. It is not a suitability recommendation.</p>
    </section>

    <div className="sg-discovery">
      <div>
        <ProvisionMap records={results} origin={origin} selected={selected} onSelect={select} />
        <section className="sg-panel sg-detail" id="sg-detail" tabIndex={-1} aria-label="Institution detail">
          {detail ? <>
            <div className="sg-row"><span className="sg-badge">GIAS source record · URN {detail.urn}</span><button onClick={() => setSelected(null)}>Close detail</button></div>
            <h2>{detail.name}</h2>
            <p>{detail.type} · {detail.locality} · {ageText(detail)}</p>
            <p>{detail.openingStatus} in this snapshot · {distanceText(detail)}</p>
            <p>{detail.address}</p>
            <div className="sg-tags"><ExternalLink href={detail.sourceUrl}>Official GIAS record</ExternalLink>{detail.schoolClaims.length ? <ExternalLink href={detail.schoolReview.websiteUrl}>Reviewed setting website</ExternalLink> : detail.website && <ExternalLink href={detail.website}>Setting website</ExternalLink>}</div>
            <h3>GIAS SEN categories</h3><p>{listText(detail.needs)}</p>
            {!detail.needs.length && <p className="sg-muted">This source does not establish which needs the setting supports. Blank categories are common for independent specialist records; check the setting’s own provision information.</p>}
            <WebsiteEvidence record={detail} />
            <h3>GIAS recorded provision</h3>
            <dl className="sg-facts">
              <dt>Special classes</dt><dd>{recorded(detail.specialClasses)}</dd>
              <dt>Resourced provision / SEN unit</dt><dd>{recorded(detail.resourcedProvision)}</dd>
              <dt>Resourced provision capacity</dt><dd>{recorded(detail.resourcedCapacity)}</dd>
              <dt>SEN unit capacity</dt><dd>{recorded(detail.senUnitCapacity)}</dd>
              <dt>Total establishment capacity</dt><dd>{recorded(detail.schoolCapacity)}</dd>
              <dt>Section 41 approval</dt><dd>{recorded(detail.section41)}</dd>
              <dt>Phase</dt><dd>{recorded(detail.phase)}</dd>
              <dt>Local authority</dt><dd>{recorded(detail.localAuthority)}</dd>
              <dt>Ward</dt><dd>{recorded(detail.ward)}</dd>
              <dt>Boarding</dt><dd>{recorded(detail.boarding)}</dd>
            </dl>
            <p className="sg-muted">Capacity fields are recorded totals, not available places. “No Special Classes” does not mean no SEN support.</p>
            <h3>Information to complete</h3>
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
          <span className="sg-badge">{(currentPage - 1) * PAGE_SIZE + i + 1} · GIAS record</span>
          <h3>{s.name}</h3><p>{s.type}</p>
          <p className="sg-muted">{s.locality} · {ageText(s)} · {distanceText(s)}</p>
          <p className="sg-muted">URN {s.urn} · {s.postcode}</p>
          {s.needs.length ? <><p className="sg-muted">GIAS categories</p><div className="sg-tags">{s.needs.map(n => <span key={n}>{n}</span>)}</div></> : <p className="sg-muted">GIAS SEN categories not recorded</p>}
          {!!s.schoolNeeds.length && <><p className="sg-muted">School-reported areas · checked {checkedDate(s.schoolReview.reviewedOn)}</p><div className="sg-tags sg-school-tags">{s.schoolNeeds.map(n => <span key={n}>{n}</span>)}</div></>}
          {s.schoolReview?.reviewStatus === 'pending-source-access' && <p className="sg-muted">Website review pending — source access blocked</p>}
          {!!s.schoolReview?.reviewNotes.length && <p className="sg-muted">Source caveats — see details</p>}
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
          ['School-reported SEND areas', s => s.schoolNeeds.length ? listText(s.schoolNeeds) : s.schoolReview?.reviewStatus === 'pending-source-access' ? 'Pending — source access blocked' : 'Not yet researched'],
          ['Website checked', s => s.schoolReview ? checkedDate(s.schoolReview.reviewedOn) : 'Not yet researched'],
          ['Source caveats', s => s.schoolReview?.reviewNotes.length ? s.schoolReview.reviewNotes.join(' ') : s.schoolClaims.length ? 'No caveats identified in website review' : 'Not yet reviewed'],
          ['GIAS recorded provision', s => listText(s.support)], ['GIAS source gaps', s => listText(s.enrichmentNeeded)],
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
      <h2>A foundation to enrich</h2>
      <p>The directory includes every active establishment in the study districts. Specialist academies, maintained specialist schools, independent specialist schools and alternative provision retain their original GIAS classifications.</p>
      <p>SEN categories are incomplete, particularly for independent schools. <ExternalLink href={metadata.senNoticeUrl}>GIAS explanation of SEN data changes</ExternalLink></p>
      <div className="sg-tags"><ExternalLink href="https://www.hants.gov.uk/educationandlearning/send">Hampshire SEND information</ExternalLink><ExternalLink href={metadata.sourceUrl}>DfE school directory</ExternalLink></div>
      <p className="sg-muted">Source file: {metadata.sourceFile}. Original source fields are retained separately from later enrichment. This app stores no child information and provides no placement decisions.</p>
    </footer>
  </div>;
}
