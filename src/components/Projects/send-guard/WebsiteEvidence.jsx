const headings = { needs: 'SEND needs described', provision: 'Provision described', admissions: 'Admissions described' };
export const checkedDate = value => new Date(`${value}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

export default function WebsiteEvidence({ record }) {
  const review = record.schoolReview;
  return <section className="sg-website-evidence" aria-label="School website SEND details">
    <h3>School website SEND details</h3>
    {!review ? <p>Not yet reviewed. Missing website evidence does not mean the school has no SEND provision.</p> : <>
      <span className="sg-badge">{record.schoolClaims.length ? 'School/operator reported' : 'Pending — source access blocked'} · checked {checkedDate(review.reviewedOn)}</span>
      <p className="sg-muted">Checking a published page is not independent verification of provision or confirmation of suitability, availability or individual therapy entitlement.</p>
      {record.schoolClaims.map(claim => {
        const source = review.sources.find(s => s.id === claim.sourceId);
        return <article key={claim.id} className="sg-evidence-claim">
          <h4>{headings[claim.kind]}</h4><p>{claim.text}</p>
          <div className="sg-tags">{claim.needTags.map(tag => <span key={tag}>{tag}</span>)}</div>
          <p className="sg-muted"><a href={source.url} target="_blank" rel="noreferrer">{source.title} ↗</a><br />{source.locator} · checked {checkedDate(claim.checkedOn)}</p>
        </article>;
      })}
      {!!review.reviewNotes.length && <aside className="sg-review-notes"><h4>Points to confirm</h4><ul>{review.reviewNotes.map(note => <li key={note}>{note}</li>)}</ul></aside>}
      {!record.schoolClaims.length && <p><a href={review.websiteUrl} target="_blank" rel="noreferrer">School/operator page — review pending ↗</a></p>}
    </>}
  </section>;
}
