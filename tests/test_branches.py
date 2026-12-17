from pathlib import Path
import json
import sys
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT/'scripts'))
from branches import validate, validate_institutions


class BranchEvidence(unittest.TestCase):
    def setUp(self):
        self.data = json.loads((ROOT/'web/branches.json').read_text())

    def test_edition_and_validated_extension(self):
        validate(self.data)
        records = self.data['records']
        self.assertEqual(sum(r['kind']=='closed' for r in records),67)
        self.assertEqual(sum(r['kind']=='moved' for r in records),11)
        self.assertEqual(sum('plan' in r for r in records),4)
        self.assertEqual(sum('effective' in r for r in records),1)
        self.assertEqual(len(self.data['notices']),3)
        records.append(dict(report='td25',kind='closed',city='Sample',province='ON',address='123 Test'))
        with self.assertRaisesRegex(ValueError,'count'):
            validate(self.data)
        self.data['reports']['td25']['closed']+=1
        validate(self.data)

    def test_no_promoting_a_proposal_to_outcome(self):
        self.data['notices'][0]['effective']=self.data['notices'][0]['plan']
        with self.assertRaisesRegex(ValueError,'announcement'):
            validate(self.data)

    def test_only_a_dated_source_can_confirm_a_day(self):
        row=next(r for r in self.data['records'] if 'plan' in r)
        row['effective']=row['plan']
        with self.assertRaisesRegex(ValueError,'exact-day'):
            validate(self.data)

    def test_move_needs_destination(self):
        row=next(r for r in self.data['records'] if r['kind']=='moved')
        del row['destination']
        with self.assertRaisesRegex(ValueError,'relocation'):
            validate(self.data)

    def test_duplicate_cannot_mask_disappearing_address(self):
        self.data['records'][2]=self.data['records'][1]
        with self.assertRaisesRegex(ValueError,'Duplicate'):
            validate(self.data)

    def test_exact_osfi_legal_id(self):
        rows=[dict(name=bank['name'],group='Banks') for bank in self.data['banks'].values()]
        validate_institutions(self.data, rows)
        with self.assertRaisesRegex(ValueError,'mapping'):
            validate_institutions(self.data,rows+rows[:1])
        rows[0]['group']='Trust Companies'
        with self.assertRaisesRegex(ValueError,'mapping'):
            validate_institutions(self.data, rows)
