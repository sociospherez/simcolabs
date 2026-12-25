# Independent specialist schools: first website review

Research checked **25 December 2026**, Europe/London. Scope is the 18 records classified `Other independent special school` in the South Hampshire GIAS directory.

**Result: 17 schools with 40 short, sourced statements; one access-blocked review remains pending.** These are school/operator descriptions, not independent verification, an individual suitability assessment, current inspection findings or confirmation of available places. Website content can change; confirm relevant details with the school before relying on them.

## Source separation

- The original `gias-south-hampshire.json` is unchanged: 413 establishments, 79 with GIAS SEN categories, 334 without.
- `src/data/send-school-enrichment.json` is a manually reviewed, URN-keyed layer. Every claim has a source ID, checked date, evidence type and short paraphrase. Every source records its URL, title, section/page locator, publisher type and access status.
- Seventeen previously blank independent-school profiles now have website-reported SEND tags. Combined coverage is 96 establishments with categories from at least one source; 317 remain without categories in either source. These counts measure evidence coverage, not places or suitable schools.
- Website claims appear beside, rather than overwrite, GIAS fields. Ages, coordinates, classification, inspection information, Section 41 and capacities are not replaced or inferred.
- School-reported needs can participate in filters and comparisons. The evidence-source selector permits GIAS-only, school-website-only, or both. The missing-GIAS view still correctly contains 334 records.
- Nine records have an age-range, campus or address caveat. The access-blocked record has its own unresolved-access note. Caveats are visible in detail and comparison; available sources are linked.

## Reviewed schools

The links below identify the principal school-specific evidence. Where additional source pages support individual therapy/admissions statements, those links and section locators are recorded on each claim in the JSON and displayed in the app. No whole-school-group offer or generic navigation text is treated as school-specific proof.

| URN | School | Evidence added | Principal source |
| --- | --- | --- | --- |
| 116564 | Southlands School | Needs profile and multidisciplinary support; age discrepancy flagged | [School profile](https://www.cambiangroup.com/specialist-education/our-schools/autism-schools/southlands-school/) |
| 116565 | Hill House School | Autism/severe learning difficulties and published specialist team | [School profile](https://www.cambiangroup.com/specialist-education/our-schools/autism-schools/hill-house-school/) |
| 116586 | Coxlease School | SEMH/autism/ADHD and individual approach; age discrepancy flagged | [Who we support](https://www.aspris.com/coxlease-school/about-us/) |
| 131556 | The Serendipity School | Needs profile and therapeutic teaching approach | [School provision](https://www.serendipity-education.com/the-serendipity-school/) |
| 135105 | Jubilee School | SEMH profile and therapeutic/behaviour support | [What we do](https://www.acornjubileeschool.co.uk/about-us/what-we-do/) |
| 135240 | Fair Ways School | Named-school SEMH offer; campus-specific autism wording kept as a caveat, not an autism filter tag | [Named school offer](https://www.fairways.co/ourservices/education/) |
| 137279 | New Forest School | Needs profile and local-authority referral process; inconsistent ages/year groups flagged | [Admissions](https://newforestschool.co.uk/about/admissions/) |
| 140046 | Clay Hill School | Autism and structured/sensory-aware approach; age/residential confirmation needed | [Who we support](https://www.aspris.com/clay-hill-school/about-us/) |
| 146774 | Kingsgate School | SEMH/autism, EHCP criteria and therapeutic programme; age discrepancy flagged | [Admissions introduction](https://www.kingsgateschool.co.uk/introduction) |
| 147655 | GLADE School | Autism provision and school-specific therapy team; multi-campus caveat | [School offer](https://www.fairways.co/ourservices/education/glade-school/) |
| 148599 | Yarrow Heights School | Needs/admissions policy and individual learning/therapy approach; age discrepancy flagged | [Admissions policy, page 4](https://www.yarrowheights.com/_files/ugd/06d25a_4e56cef9f8484a6b95d8a106d09e0a83.pdf) |
| 149863 | Dibden Park School | Needs, local-authority referrals and conditional clinical support | [School profile](https://www.dibdenparkschool.co.uk/) |
| 149906 | Light Years School | Assessed primary-age autism/SEND admissions and conditional OT access | [Admissions](https://www.lightyearseducation.co.uk/Admissions/) |
| 150798 | New Avenue School | SEMH and personalised whole-child approach | [School profile](https://www.newavenueschool.co.uk/) |
| 150911 | Bower Lodge School | Autism, communication/sensory needs and clinical approach | [School profile](https://www.bowerlodgeschool.co.uk/) |
| 151336 | All’s Well | SEMH curriculum, relational teaching and admissions description | [Curriculum](https://www.allswellschool.co.uk/curriculum) |
| 152180 | New Forest Alternative Provision | **Pending:** access-verification screen prevented reading the provider page; indexed snippets were not converted into facts | [Provider page](https://newforestcare.com/new-forest-alternative-provision/) |
| 152356 | East Street Farm | Autism/EBSA and therapeutic education; address discrepancy left unresolved | [School approach](https://mindsenseability.co.uk/east-street-farm/about-east-street-farm-school/) |

## Conservative tagging

ASD/ASC/autism, explicit SEMH, SLCN, specific learning difficulty, moderate learning difficulty and severe learning difficulty descriptions are mapped to the corresponding existing filter labels only where the source supports the concept. This is a discovery aid, not a new official GIAS classification. General “learning difficulties” is not silently upgraded to moderate/severe difficulty. New labels for ADHD, emotionally based school avoidance and sensory processing are explicitly marked school-reported.

Qualifications are preserved: therapies which “may include” a service or depend on EHCP/assessment are described conditionally. A therapy team is not a guarantee of direct sessions for every pupil. School marketing claims about quality, inspection ratings, accreditation or outcomes are not imported as ratings.

For Fair Ways, the SEMH filter tag comes from the provider’s specifically named Fair Ways School section. Autism is mentioned only as a Fort Wallington campus-specific statement/caveat; it is not applied as an autism tag at the mapped Swanwick site. The GLADE offer uses its own named school page, not the combined group offer.

## Remaining work

1. Obtain an accessible school/provision document or direct confirmation for NFAP. Until then its evidence status remains pending and it contributes no website SEND tags.
2. Confirm discrepancies directly with schools. For example, Southlands’ profile says 7–16 while GIAS records 7–18; the current East Street Farm page gives a different address from GIAS. No coordinates or age limits have been guessed.
3. Research missing therapy/admissions details school by school, keeping claims individually sourced. The first pass does not complete every SEND field.
4. Revisit website claims periodically and record a new actual checked date only after reading the source again. There is no automatic refresh schedule in this change.

Edit the enrichment JSON independently of GIAS imports. Keep source IDs stable, attach changed claims to their actual school-specific source and checked date, and leave inaccessible or ambiguous evidence pending. `pending-source-access` or unread sources cannot contribute searchable facts, even if claims are accidentally entered.

## Validation

`node --test scripts/test-provision.mjs scripts/test-school-enrichment.mjs` covers the 18-URN scope, 17/1 review statuses, all 40 source-linked claims, unchanged GIAS values, non-mutating refresh-safe joins, blocked-source rejection, source-specific filters, combined/missing coverage and preservation of age/address/campus caveats. The browser journey checks separate GIAS/website sections, source links and dates, comparison across evidence filters, pending access without facts, and six responsive/theme layouts. Production build and IIS configuration copying are checked separately. No merge or server deployment is part of this review.
