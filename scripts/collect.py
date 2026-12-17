from source import *
from branches import validate_institutions
import csv, io

KEY = "b27ec3ef-7338-4e76-a6fd-128339a92df5"
URL = (
    "https://open.canada.ca/data/dataset/"
    + KEY
    + "/resource/945045fa-2de0-47d4-aad2-144d69467824/download/who_we_regulate_fi_eng.csv"
)


def parse(raw):
    rows = []
    for r in csv.DictReader(io.StringIO(raw.decode("utf-8-sig"))):
        group = r["FI Group Name"].strip()
        if group not in (
            "Banks",
            "Loan Companies",
            "Trust Companies",
            "Foreign Bank Representative Offices",
        ):
            continue
        name = " ".join(
            (r["Company Name"].strip() or r["Canadian Trade Company Name"]).split()
        )
        if not name:
            raise ValueError("Missing institution name")
        trade = r["Canadian Trade Company Name"].strip()
        rows.append(
            dict(
                name=name,
                trade=trade if trade != name else "",
                group=group,
                industry=r["FI Industry Name"].strip(),
            )
        )
    return sorted(rows, key=lambda x: x["name"])


if __name__ == "__main__":
    seed = options()
    raw = fetch(URL, "bank0", seed)
    rows = parse(raw)
    if len(rows) < 100:
        raise ValueError("Unexpected OSFI file size")
    names = {x["name"] for x in rows}
    missing = set(json.loads((ROOT / "web/aliases.json").read_text())["names"]) - names
    if missing:
        raise ValueError("Review trade name mapping " + str(missing))
    validate_institutions(json.loads((ROOT / "web/branches.json").read_text()), rows)
    save("institutions.json", rows)
    status(seed, count=len(rows), source=URL, sha256=hashlib.sha256(raw).hexdigest())
