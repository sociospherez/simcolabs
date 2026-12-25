"""Build the public regional directory from a user-supplied GIAS ZIP/CSV.

Requires Python 3.10+ and pyproj==3.7.2. Raw extracts remain outside public/.
Usage: python scripts/import-gias.py PATH_TO_ZIP_OR_MAIN_CSV
"""
import argparse
import collections
import csv
import datetime
import hashlib
import io
import json
import math
from pathlib import Path
import re
import zipfile
from urllib.parse import urlsplit

from pyproj import Transformer

DISTRICTS = {'Southampton', 'Portsmouth', 'Eastleigh', 'Fareham', 'Gosport', 'Havant', 'New Forest'}
ACTIVE = {'Open', 'Open, but proposed to close'}
EMPTY = {'', 'not applicable', 'not recorded', 'unknown'}
PROVISION = {'Resourced provision', 'SEN unit', 'Resourced provision and SEN unit'}
SOURCE = 'https://www.get-information-schools.service.gov.uk/'
SEN_NOTICE = SOURCE + 'News/Article/6fd4f977'


def number(value):
    try:
        n = int(value)
        return n if n >= 0 else None
    except (ValueError, TypeError):
        return None


def date(value):
    if not value:
        return None
    try:
        return datetime.datetime.strptime(value, '%d-%m-%Y').date().isoformat()
    except ValueError:
        return None


def website(value):
    value = value.strip()
    if not value:
        return None
    if '://' not in value:
        value = 'https://' + value
    parts = urlsplit(value)
    return value if parts.scheme in {'https', 'http'} and parts.hostname and '.' in parts.hostname and not parts.username and not any(c.isspace() for c in value) else None


def build(raw, filename):
    required = {'URN', 'EstablishmentName', 'TypeOfEstablishment (name)', 'EstablishmentStatus (name)',
                'DistrictAdministrative (name)', 'Easting', 'Northing', 'SEN1 (name)', 'LastChangedDate'}
    try:
        text = raw.decode('utf-8-sig')
        encoding = 'utf-8-sig'
    except UnicodeDecodeError:
        text = raw.decode('cp1252')
        encoding = 'cp1252'
    reader = csv.DictReader(io.StringIO(text, newline=''))
    missing = required - set(reader.fieldnames or [])
    if missing:
        raise ValueError(f'Missing required columns: {sorted(missing)}')
    # PROJ's established OSGB36 -> WGS84 transformation. No network grid download.
    transformer = Transformer.from_crs('EPSG:27700', 'EPSG:4326', always_xy=True)
    seen = set()
    records = []
    total = 0
    for row in reader:
        total += 1
        urn = row['URN'].strip()
        if not urn.isdigit() or urn in seen:
            raise ValueError(f'Invalid or duplicate URN at source row {total + 1}')
        seen.add(urn)
        if row['DistrictAdministrative (name)'] not in DISTRICTS or row['EstablishmentStatus (name)'] not in ACTIVE:
            continue
        east, north = number(row['Easting']), number(row['Northing'])
        lat = lng = None
        if east is not None and north is not None and 0 < east < 700000 and 0 < north < 1300000:
            x, y = transformer.transform(east, north)
            if math.isfinite(x) and math.isfinite(y) and -8 < x < 3 and 49 < y < 61:
                lng, lat = round(x, 6), round(y, 6)
        needs = list(dict.fromkeys(row.get(f'SEN{i} (name)', '').strip() for i in range(1, 14)
                                   if row.get(f'SEN{i} (name)', '').strip().lower() not in EMPTY))
        provision = row.get('TypeOfResourcedProvision (name)', '').strip()
        special = row.get('SpecialClasses (name)', '').strip()
        establishment_type = row['TypeOfEstablishment (name)']
        support = []
        if provision in PROVISION:
            support.append(provision)
        if special == 'Has Special Classes':
            support.append('Special classes recorded')
        signals = bool(needs or support or 'special' in establishment_type.lower())
        low, high = number(row.get('StatutoryLowAge')), number(row.get('StatutoryHighAge'))
        if low is not None and high is not None and low > high:
            raise ValueError(f'Inverted ages for {urn}')
        records.append({
            'id': urn, 'urn': urn, 'name': row['EstablishmentName'],
            'type': establishment_type, 'typeCode': row.get('TypeOfEstablishment (code)'),
            'typeGroup': row.get('EstablishmentTypeGroup (name)') or None,
            'locality': row['DistrictAdministrative (name)'], 'localAuthority': row.get('LA (name)'),
            'ward': row.get('AdministrativeWard (name)') or None,
            'phase': row.get('PhaseOfEducation (name)') or None,
            'openingStatus': row['EstablishmentStatus (name)'],
            'minAge': low, 'maxAge': high, 'lat': lat, 'lng': lng,
            'address': ', '.join(row.get(k, '').strip() for k in ['Street', 'Locality', 'Address3', 'Town', 'Postcode'] if row.get(k, '').strip()),
            'postcode': row.get('Postcode') or None,
            'website': website(row.get('SchoolWebsite', '')), 'telephone': row.get('TelephoneNum') or None,
            'needs': needs, 'support': support, 'sendRecorded': signals,
            'specialClasses': special or None, 'resourcedProvision': provision or None,
            'resourcedCapacity': number(row.get('ResourcedProvisionCapacity')),
            'senUnitCapacity': number(row.get('SenUnitCapacity')),
            'schoolCapacity': number(row.get('SchoolCapacity')),
            'section41': row.get('Section41Approved (name)') or None,
            'boarding': row.get('Boarders (name)') or None,
            'lastChanged': date(row.get('LastChangedDate')),
            'sourceUrl': SOURCE + f'Establishments/Establishment/Details/{urn}',
            'enrichmentNeeded': [label for label, missing in [
                ('SEN categories', not needs), ('Location coordinates', lat is None),
                ('School website', not website(row.get('SchoolWebsite', ''))),
                ('Age range', low is None or high is None),
            ] if missing],
        })
    match = re.fullmatch(r'edubasealldata(\d{8})\.csv', filename)
    if not match:
        raise ValueError('Expected main file named edubasealldataYYYYMMDD.csv')
    snapshot = datetime.datetime.strptime(match.group(1), '%Y%m%d').date().isoformat()
    records.sort(key=lambda r: int(r['urn']))
    metadata = {
        'source': 'Department for Education — Get Information About Schools',
        'sourceUrl': SOURCE, 'sourceFile': filename, 'snapshotDate': snapshot,
        'sourceSha256': hashlib.sha256(raw).hexdigest(), 'encoding': encoding,
        'nationalRecordCount': total, 'recordCount': len(records),
        'scope': sorted(DISTRICTS), 'includedStatuses': sorted(ACTIVE),
        'coordinateConversion': 'EPSG:27700 to EPSG:4326 via pyproj; approximate school-site points, not entrances',
        'senNoticeUrl': SEN_NOTICE,
        'counts': {
            'mapped': sum(r['lat'] is not None for r in records),
            'withSenCategories': sum(bool(r['needs']) for r in records),
            'withoutSenCategories': sum(not r['needs'] for r in records),
            'withSendIndicators': sum(r['sendRecorded'] for r in records),
            'needingEnrichment': sum(bool(r['enrichmentNeeded']) for r in records),
            'byLocality': dict(sorted(collections.Counter(r['locality'] for r in records).items())),
        },
    }
    return {'metadata': metadata, 'records': records}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source', type=Path)
    parser.add_argument('--output', type=Path, default=Path(__file__).resolve().parents[1] / 'src/data/gias-south-hampshire.json')
    args = parser.parse_args()
    if zipfile.is_zipfile(args.source):
        with zipfile.ZipFile(args.source) as archive:
            candidates = [n for n in archive.namelist() if re.fullmatch(r'edubasealldata\d{8}\.csv', n)]
            if len(candidates) != 1:
                raise ValueError('ZIP must contain exactly one main establishment CSV')
            filename = candidates[0]
            data = build(archive.read(filename), filename)
    else:
        data = build(args.source.read_bytes(), args.source.name)
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print(json.dumps(data['metadata'], indent=2, ensure_ascii=False))


if __name__ == '__main__':
    main()
