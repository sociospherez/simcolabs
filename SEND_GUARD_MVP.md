# SEND Guard Provision Explorer

School-website enrichment is now available alongside the unchanged GIAS snapshot. See [the independent-school review](SCHOOL_WEBSITE_REVIEW.md) for the 14 sourced school profiles, one pending review, provenance policy, source links and remaining questions. Website evidence is labelled separately throughout discovery, detail and comparison.

## Current directory

The original 14 fictional demonstration settings have been replaced by 326 real GIAS establishment records from the user-supplied government extract. This is a directory foundation to enrich, not a live SEND-service assessment.

- Route: `/send-guard/provision-explorer`
- Entry point: `/projects/ai-for-send` → Open Provision Explorer MVP
- Dataset: `src/data/gias-south-hampshire.json`
- Source service: [Department for Education — Get Information About Schools](https://www.get-information-schools.service.gov.uk/)
- Main source file: `edubasealldata20261224.csv`
- Snapshot date inferred from the source filename: **24 December 2026**
- Source CSV SHA-256: `b3ee043a187399a712be1500e9454526918252c0f227b349014e050861e36d61`
- User supplied generated-download URL: https://www.get-information-schools.service.gov.uk/Downloads/Generated/1c8d11bb-87c4-4235-8180-ea7081ed7860

The generated-download URL was not retrievable through the web tool. The actual local archive was read directly; no independent field-by-field verification of the GIAS extract has been performed; separately labelled school-site enrichment is documented below. Labels say GIAS source record, not verified provision. `LastChangedDate` is a source-record update date, not a verification date for every field.

## Scope and coverage

The main CSV contains 52,661 unique establishment URNs. Import records with status `Open` or `Open, but proposed to close`, located in six administrative districts. Status is retained per record. Closed/proposed establishments are not included. All establishment types are retained, including further/higher education, nurseries and alternative provision; the type filter uses the original GIAS labels.

| District | Included records |
| --- | ---: |
| Portsmouth | 67 |
| Eastleigh | 47 |
| Fareham | 48 |
| Gosport | 32 |
| Havant | 48 |
| New Forest | 84 |
| **Total** | **326** |

Southampton administrative district is excluded following the requested scope correction (87 records removed from the earlier 413-record selection). The national extract did not require its inclusion: it was an explicit importer whitelist choice. Schools in the six included districts remain even if their postal town/address says Southampton.

This is a study-area definition, not a claim that South Hampshire is an administrative county. District, local authority and address locality are distinct. Import selection uses district and status rather than a free-text address or the local authority alone.

- 325 records have map coordinates; one (URN 152356, East Street Farm) remains discoverable without coordinates.
- 63 records have at least one meaningful SEN category; 263 do not.
- 87 have a recorded SEND indicator: a special establishment type, SEN category, positive special-classes flag, resourced provision or SEN unit.
- 266 have at least one core enrichment gap: SEN categories, coordinates, website or age range.
- All 15 `Other independent special school` records remain in the directory despite blank SEN categories.

These measures are evidence coverage, not quality, suitability or available places. The [GIAS SEN-data notice](https://www.get-information-schools.service.gov.uk/News/Article/6fd4f977) explains missing/outdated provision-type data for certain independent/non-maintained establishments. A blank does not mean no support. `No Special Classes` does not mean no SEN support. Recorded capacity is not vacancies; no subtraction from pupil counts is used.

## Import and refresh

Python is needed only to regenerate the committed data. The website remains a static React app with no new browser/runtime dependencies or database.

```sh
python -m pip install -r scripts/requirements-gias.txt
python scripts/import-gias.py /path/to/extract.zip
```

Alternatively pass the extracted main `edubasealldataYYYYMMDD.csv`. Optional `--output PATH` permits a review import without replacing the current dataset. The importer:

1. Reads only the main establishment file from the ZIP, without extracting arbitrary archive paths.
2. Decodes UTF-8 BOM or Windows-1252, checks required columns, rejects invalid/duplicate URNs and invalid age ordering.
3. Retains active records in the study districts and whitelists fields relevant to discovery.
4. Converts British National Grid coordinates (EPSG:27700) into WGS84 (EPSG:4326) via pinned `pyproj==3.7.2`; missing/zero coordinates remain null. Conversion is approximate school-site location, not an entrance or route. PROJ uses locally available transformations; no remote grids are required.
5. Preserves original classification and SEN labels, and records field gaps without inventing provision. Zero capacity remains zero; missing capacity remains null.
6. Records source filename, snapshot date, SHA-256, national/regional totals and completeness counts. Output is deterministic for the same source bytes and conversion environment.

After refreshing, review status/type/count changes and the snapshot date, run tests, then rebuild the site. A refresh is manual; the app does not poll GIAS. Do not drop missing-SEN records during an update.

Keep raw extracts outside `public/` and outside the deployment output. The importer publishes only the selected regional directory fields; any separately tracked raw archive is not part of the directory selection. Governance-person records, headteacher names, proprietor names, national demographic records, trust-membership files and overlapping national subsets are not published by this importer. Do not put `extract.zip` in the deployed `public/` folder: Vite would copy it into the static output.

## Interface behaviour

The introduction lists the six covered areas. A public-facing legend uses shared icon-and-text labels for GIAS records, school-reported information, missing information, pending reviews and points to confirm. Those same labels appear in results, profiles and comparison cells. Native expandable information panels hold source/date guidance and filter explanations, with keyboard operation and visible focus. Missing information is never labelled as a lack of support.

Search now offers local suggestions for school names/URNs, recorded school postcodes and the six covered areas. Suggestions are built entirely from the committed regional directory; there is no external address/postcode API, new service account or network request while typing. This is a setting-discovery search, not a residential address geocoder. Distance is still measured from the separate named search centre.

The accessible combobox supports arrow keys, Enter, Escape, click selection and a clear action. School choices use exact URN identity; duplicate postcodes share one suggestion and retain all matching settings. Postcode spacing/case is normalised. Area choices set the district; changing that district clears the old area choice. Other filters remain in place, with a specific “Clear other filters” recovery when they hide a known local match. A term such as London or an absent postcode gets a local-coverage explanation and a “Browse covered areas” action, rather than implying no provision exists or that a postcode is invalid. An unrecognised query is not sent to a national directory.

- Search by name, URN, postcode, original type, district or recorded SEN category.
- Combine original establishment type, recorded SEN category, age, district and 5/10/20-mile filters.
- Show all records, recorded SEND indicators, missing SEN categories, or records needing core enrichment.
- Distances are Haversine straight-line miles from named town centres. Unknown locations sort last and are excluded from radius filters; unknown ages are excluded when an age is selected.
- Paginate 20 results at a time; the map uses all filtered, locatable records, independent of the visible results page.
- Group nearby visible map points; groups zoom in and offer a choice list at maximum zoom, including coincident locations. Selecting a setting recentres the map when coordinates exist and focuses its details. Drag, arrow keys, zoom/reset and tile-failure fallback are supported.
- Compare up to three settings across pages and filters. State is in memory and resets on reload.
- Show per-record source link, original fields, last-change date and missing information; school website URLs are restricted to HTTP(S).
- District insights and coverage totals reflect the full filtered results, not just the current page.

## Enrichment model

The source directory is the first layer. `src/data/send-school-enrichment.json` is the separate, URN-keyed website-research layer, so a GIAS refresh does not overwrite researched information. Each website claim has a value, source reference, checked date and school-reported evidence type. School and operator descriptions are not direct school confirmation or independent verification. Remaining priorities include more provision/therapy/admissions detail, inspection links and accessibility/transport information. Current vacancies require a separate reliable source and freshness policy. Pending/unread sources are excluded from searchable facts.

Neither a special establishment classification nor SEN tags demonstrate suitability for an individual. Inspection findings and rankings are not inferred from establishment type, capacity or missing data. No child details, accounts, postcode geocoding or travel routing are implemented.

## Architecture and deployment

The root `index.html` loads `src/main.jsx`; React Router is rendered inside the shared `PageShell`. React 18, Vite and Tailwind remain the stack, using the existing light/night tokens. The directory route is lazy-loaded so the regional dataset is not bundled into the initial load of unrelated pages. The shared fixed header now explicitly anchors to the top to prevent a displaced header after navigation/resizing; the Explorer's light-theme background keeps text readable over the shared backdrop.

The root build uses `src/`, not the alternative app copies, archives or checked-in `dist`.

```sh
npm run dev
npm run build
```

For IIS, deploy the complete generated `dist` folder. The existing `public/web.config` is copied by Vite and provides the SPA fallback; IIS URL Rewrite must be installed. Do not open the HTML via `file://`. No live server deployment or merge is performed by this feature.

OSM raster tiles require network access and retain visible attribution linked to https://www.openstreetmap.org/copyright. Browser caching is used without bulk download/offline caching. Arrange suitable tile hosting for production scale.

## Validation

```sh
node --test scripts/test-provision.mjs
python scripts/test-import-gias.py
# With Playwright installed and Vite running:
node scripts/check-provision.cjs
```

The browser checker accepts `PLAYWRIGHT_MODULE`, `PLAYWRIGHT_CHANNEL` and `PROVISION_BASE_URL` environment overrides. Screenshots are saved under ignored `review/`.

Six Node tests and three importer tests cover source integrity/count reconciliation, status/scope rules, encoding, duplicate/schema rejection, coordinate control point, absent coordinates, age/radius boundaries, safe URLs, zero vs missing values, evidence filters and marker grouping. The Chromium journey checks the concept-page entry, 326-record count, pagination, incomplete independent specialist profiles, evidence filters, unlocated setting, source links, comparison limits/retention/clear, map-group zoom, focus/panning, district insights, reload and existing routes. Six viewport/theme combinations (390/768/1440 × light/night) are checked for horizontal overflow, with visual review of mobile and desktop screenshots. Tile failure is simulated separately. Production output is built to ignored `.send-guard-build` during review to preserve checked-in `dist`.
