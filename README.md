# [Bank Family](https://coolcode.ca/bankfamily/)

Look up a banking name, compare possible legal institutions and follow each one into the federal register and complaint records.

<!-- coolcode:guide -->
Try Oaken Financial to see why one brand can point to two legal issuers. Use the name on your agreement to check which institution applies.
<!-- /coolcode:guide -->

OSFI institution names are checked weekly. Selected trade names are reviewed against CDIC separately.

The name filter runs here. Following a related search passes the name to the selected tool.

## Expand or customize

Edit the controls and examples in web/index.html and the matching rules in web/model.mjs. Run `node --test tests/*.test.mjs`, `python -m unittest discover -s tests` and `python scripts/build.py`. Then run `python scripts/collect.py` to populate dist/data. The collector reads the official URLs in that script. It checks required fields before publication. The source date and check time have different meanings. Run `python tests/browser_smoke.py` with Playwright and Chromium installed. Push to main to publish through Pages. The Pages workflow can also be run manually.

OSFI’s [Who we regulate](https://open.canada.ca/data/en/dataset/b27ec3ef-7338-4e76-a6fd-128339a92df5) is adapted under the Open Government Licence – Canada. The collector omits individual contacts and insurance records. A foreign office may have only a Canadian trading name. Check the [CDIC list](https://www.cdic.ca/depositors/list-of-members/) before editing web/aliases.json and its review date. Keep shortcuts separate. No parent company, coverage or automatic complaint attribution is inferred.
