import sys, pathlib

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / "scripts"))
import unittest
from collect import parse


class TestBank(unittest.TestCase):
    def test_no_contacts(self):
        r = parse(
            b"Company Name,Canadian Trade Company Name,FI Group Name,FI Industry Name,Representative Name\n,Example,Banks,Branches,Private"
        )
        self.assertEqual(r[0]["name"], "Example")
        self.assertNotIn("Private", str(r))
