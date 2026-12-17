# [Bank Family](https://coolcode.ca/bankfamily/)

Look up a banking name, compare possible legal institutions and follow each one into the federal register and complaint records.

<!-- coolcode:guide -->
Try Oaken Financial to see why one brand can point to two legal issuers. Use the name on your agreement to check which institution applies.
Open Bank history and follow the names that came together under TD. Compare those changes with recorded failures in Canada and the US. Open Branch diary from a listed bank to check a street address, distinguish a relocation from a closure and follow the evidence for the date.
<!-- /coolcode:guide -->

OSFI institution names are checked weekly. Selected trade names are reviewed against CDIC separately.

The name filter runs here. Following a related search passes the name to the selected tool.

## Expand or customize

Edit the controls and examples in web/index.html and the matching rules in web/model.mjs. Run `node --test tests/*.test.mjs`, `python -m unittest discover -s tests` and `python scripts/build.py`. Then run `python scripts/collect.py` to populate dist/data. The collector reads the official URLs in that script. It checks required fields before publication. The source date and check time have different meanings. Run `python tests/browser_smoke.py` with Playwright and Chromium installed. Push to main to publish through Pages. The Pages workflow can also be run manually.

OSFI’s [Who we regulate](https://open.canada.ca/data/en/dataset/b27ec3ef-7338-4e76-a6fd-128339a92df5) is adapted under the Open Government Licence – Canada. The collector omits individual contacts and insurance records. A foreign office may have only a Canadian trading name. Check the [CDIC list](https://www.cdic.ca/depositors/list-of-members/) before editing web/aliases.json and its review date. Keep shortcuts separate. No parent company, coverage or automatic complaint attribution is inferred.

## Branch Diary

[Reported outcomes](https://coolcode.ca/bankfamily/?view=branches) are separate from [notices](https://coolcode.ca/bankfamily/?view=branches&scope=notices). Search either view by location and follow a selected bank into the name lookup. A shared link can include the search in its fragment. Branch evidence is manually reviewed separately from the weekly directory.

The December 2026 pilot covers the fiscal year November 1, 2024 through October 31, 2025 at three banks. We checked TD’s page 12 (14 closures and 3 relocations), Royal Bank’s pages 16–17 (12 and 17 closures plus 3 relocations) and National Bank’s page 17 (23 closures and 5 relocations). The source links are in `web/branches.json`. We retain RBC’s same-address relocation at The Kingsway and distinguish former HSBC Canada branches. Separately, two reports from CambridgeToday identify the later closure of TD’s Preston branch on November 7, 2025. Four earlier news sources give planned dates for fiscal-year closures, which we label separately from the bank’s confirmation of the year. Three Bank of China (Canada) notices describe plans only.

To extend this pilot, add the bank’s exact OSFI legal name under a stable local key in `banks`. The OSFI file supplies no permanent numeric ID. For a completed event, review the original report, add the source page, confirmed window and expected totals to `reports`, then add each street address once in `records`. Require a destination for a move and an extra source for a proposed date. Reserve `effective` for a confirmed exact day with supporting coverage. Put announcements in `notices` with the issue date, planned date, destination and a direct source. Never promote a notice on the passage of time or a missing directory entry. Review counts and update `reviewed` and tests before following the standard build, collection and publication steps above. The build reconciles counts and checks dates. Collection checks each short key against one exact legal name in the Banks group.

## Historical records and name changes

[Bank history](https://coolcode.ca/bankfamily/?view=history) keeps the original lookup separate from a historical archive. Try Central Guaranty for a failure and asset purchase, or follow the TD and Royal Bank name paths. The Canadian changes are a selection with individual source links. Name matches connect related records without implying a transfer of accounts, liabilities or a current legal relationship.

The December 2026 edition includes all 43 [CDIC member failures](https://www.cdic.ca/about/our-history/history-of-failures/) in the source and [US FDIC failures](https://banks.data.fdic.gov/bankfind-suite/failures) through December 2025. Only RESTYPE=FAILURE is used. BIDNAME is an original data field that can be a disposition rather than a successor. US assistance records are excluded. Counts have different coverage and are unsuitable for comparing risk.

To extend, review each dated claim in scripts/lineage.json against an institutional source and add the original URL. Run `python scripts/history.py` to refresh the edition from CDIC and api.fdic.gov/banks/failures. An optional input folder contains the original cdic HTML and fd.json response. Review CDIC counts, unique IDs, coverage cutoff, tests and the web/study.json diff before release. The normal weekly OSFI workflow and directory run independently.
