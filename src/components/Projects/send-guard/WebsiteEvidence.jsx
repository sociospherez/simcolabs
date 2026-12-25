import EvidenceLabel, { EvidenceIcon } from './EvidenceLabel';

const headings = { needs: 'SEND needs described', provision: 'Provision described', admissions: 'Admissions described' };
export const checkedDate = value => new Date(`${value}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

export default function WebsiteEvidence({ record }) {
  const review = record.schoolReview;
  return <section className="sg-website-evidence" aria-label="School website SEND details">
    <h3>School website SEND details</h3>
    {!review ? <><EvidenceLabel kind="missing">Not recorded · website not yet reviewed</EvidenceLabel><p className="sg-muted">This setting may still offer SEND support. Check with the school.</p></> : <>
      <EvidenceLabel kind={record.schoolClaims.length ? 'school' : 'pending'} />
      <p className="sg-muted">{record.schoolClaims.length ? 'Checked' : 'Review attempted'} {checkedDate(review.reviewedOn)}</p>
      <details className="sg-info-panel"><summary><EvidenceIcon /> About school-reported information</summary><div><p>These are descriptions published by the school or its operator. Confirm current provision, suitability and any individual therapy arrangements with the setting.</p></div></details>
      {record.schoolClaims.map(claim => {
        const source = review.sources.find(s => s.id === claim.sourceId);
        return <article key={claim.id} className="sg-evidence-claim">
          <h4>{headings[claim.kind]}</h4><p>{claim.text}</p>
          <div className="sg-tags">{claim.needTags.map(tag => <span key={tag}>{tag}</span>)}</div>
          <p className="sg-muted"><a href={source.url} target="_blank" rel="noreferrer">{source.title} ↗</a><br />{source.locator} · checked {checkedDate(claim.checkedOn)}</p>
        </article>;
      })}
      {!!review.reviewNotes.length && <aside className="sg-review-notes"><h4><EvidenceLabel kind={record.schoolClaims.length ? 'caution' : 'pending'} /></h4><ul>{review.reviewNotes.map(note => <li key={note}>{note}</li>)}</ul></aside>}
      {!record.schoolClaims.length && <p><a href={review.websiteUrl} target="_blank" rel="noreferrer">School/operator page — review pending ↗</a></p>}
    </>}
  </section>;
}
