import csv
import importlib.util
import io
import unittest
from pathlib import Path

spec = importlib.util.spec_from_file_location('gias_import', Path(__file__).with_name('import-gias.py'))
gias = importlib.util.module_from_spec(spec)
spec.loader.exec_module(gias)


class ImportTests(unittest.TestCase):
    def fixture(self, rows):
        fields = ['URN', 'EstablishmentName', 'TypeOfEstablishment (name)', 'EstablishmentStatus (name)',
                  'DistrictAdministrative (name)', 'Easting', 'Northing', 'SEN1 (name)', 'LastChangedDate',
                  'StatutoryLowAge', 'StatutoryHighAge', 'SchoolWebsite', 'SchoolCapacity']
        stream = io.StringIO(newline='')
        writer = csv.DictWriter(stream, fieldnames=fields)
        writer.writeheader()
        for overrides in rows:
            row = dict.fromkeys(fields, '')
            row.update({'URN': '123456', 'EstablishmentName': 'École test', 'TypeOfEstablishment (name)': 'Other independent special school',
                        'EstablishmentStatus (name)': 'Open', 'DistrictAdministrative (name)': 'Fareham'})
            row.update(overrides)
            writer.writerow(row)
        return stream.getvalue().encode('cp1252')

    def test_scope_status_and_encoding(self):
        result = gias.build(self.fixture([{}, {'URN': '2', 'EstablishmentStatus (name)': 'Closed'},
                                          {'URN': '3', 'DistrictAdministrative (name)': 'London'},
                                          {'URN': '4', 'DistrictAdministrative (name)': 'Southampton'}]), 'edubasealldata20261224.csv')
        self.assertEqual(result['metadata']['nationalRecordCount'], 4)
        self.assertEqual(result['metadata']['recordCount'], 1)
        self.assertEqual(result['records'][0]['name'], 'École test')
        self.assertTrue(result['records'][0]['sendRecorded'])
        self.assertEqual(result['records'][0]['needs'], [])

    def test_coordinates_missingness_and_zero(self):
        record = gias.build(self.fixture([{'Easting': '651409', 'Northing': '313177', 'SchoolCapacity': '0'}]), 'edubasealldata20261224.csv')['records'][0]
        # Published OS test point, transformed into WGS84 rather than OSGB36 lat/lon.
        self.assertAlmostEqual(record['lat'], 52.657976, places=4)
        self.assertAlmostEqual(record['lng'], 1.716038, places=4)
        self.assertEqual(record['schoolCapacity'], 0)
        self.assertIsNone(record['minAge'])
        missing = gias.build(self.fixture([{'Easting': '0', 'Northing': '0'}]), 'edubasealldata20261224.csv')['records'][0]
        self.assertIsNone(missing['lat'])
        self.assertIsNone(missing['lng'])

    def test_duplicate_keys_schema_and_urls(self):
        with self.assertRaises(ValueError):
            gias.build(self.fixture([{}, {}]), 'edubasealldata20261224.csv')
        with self.assertRaises(ValueError):
            gias.build(b'URN,Name\n123,Test\n', 'edubasealldata20261224.csv')
        self.assertIsNone(gias.website('javascript:alert(1)'))
        self.assertIsNone(gias.website('https://user:password@example.com'))
        self.assertEqual(gias.website('www.example.com'), 'https://www.example.com')


if __name__ == '__main__':
    unittest.main()
