"""Test the actual built pages under a project prefix at mobile and desktop sizes."""

import os, json, threading, functools
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
k = json.loads((root / "tool.json").read_text())["id"]


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


server = ThreadingHTTPServer(
    ("127.0.0.1", 0), functools.partial(Handler, directory=str(root))
)
threading.Thread(target=server.serve_forever, daemon=True).start()
base = f"http://127.0.0.1:{server.server_port}/dist/"
(root / "browser-checks").mkdir(exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
    for width in [375, 1240]:
        t = b.new_page(viewport={"width": width, "height": 870})
        errors = []
        t.on("pageerror", lambda e: errors.append(str(e)))
        t.route(
            "**/assets/**", lambda r: r.fulfill(content_type="text/javascript", body="")
        )
        if k == "noticegarage":
            t.route(
                "**/vehicle-history/data/index.json",
                lambda r: r.fulfill(
                    json=dict(
                        retrieved="2026-01-01",
                        makes=[dict(make="HONDA", file="a.json")],
                    )
                ),
            )
            t.route(
                "**/vehicle-history/data/a.json",
                lambda r: r.fulfill(
                    json=[
                        dict(
                            number="123",
                            date="2020-01-01",
                            system="Example",
                            description="Example",
                            variants=[["CIVIC", "2016"], ["CIVIC", "2017"]],
                        )
                    ]
                ),
            )
        t.goto(base)
        if k == "noticegarage":
            t.wait_for_selector("#makes option", state="attached")
            t.click("#example")
            t.wait_for_selector("article details")
            assert "1 shared" in t.inner_text("#summary")
            t.check("#keep")
            t.reload()
            t.wait_for_selector("article details")
            t.uncheck("#keep")
            t.click("#clear")
            t.fill("#year", "2019")
            t.click("#add button")
            t.get_by_text("0 matching notices").wait_for()
        elif k == "bankfamily":
            t.wait_for_selector("article")
            assert t.locator("article").count() >= 2
            t.fill("#q", "Simplii")
            assert "Canadian Imperial Bank" in t.inner_text("#results")
            t.fill("#q","RBC")
            t.set_default_timeout(5500)
            t.click('#results a[href="?view=branches&bank=rbc"]')
            t.wait_for_selector("#branch-count")
            assert "29 closed" in t.inner_text("#branch-count")
            assert t.input_value("#branch-bank")=="rbc"
            t.fill("#branch-query","Langley")
            assert "20045 Langley Bypass" in t.inner_text("#branch-results")
            assert "former HSBC" in t.inner_text("#branch-results")
            assert "Langley" not in t.url.split("#")[0]
            t.reload()
            t.wait_for_selector("#branch-results")
            assert t.input_value("#branch-query")=="Langley"
            t.click("#branch-clear")
            t.select_option("#branch-kind","moved")
            assert "11 relocated" in t.inner_text("#branch-count")
            assert "405A Patricia" in t.inner_text("#branch-results")
            t.fill("#branch-query","absentvalue")
            assert "No records match" in t.inner_text("#branch-results")
            t.click("#notices")
            assert t.locator("#branch-results article").count()==4
            assert "Apr 29, 2017" in t.inner_text("#branch-results")
            assert not t.locator("#branch-results .closed").count()
            assert t.evaluate("document.documentElement.scrollWidth<=innerWidth+1"), width
            t.click("#outcomes")
            t.click("#branch-next")
            assert t.locator("#branch-results article").count()==24
            t.select_option("#branch-bank","td")
            t.locator("#study-tabs").evaluate("e=>e.scrollIntoView()")
            t.screenshot(path=root / "browser-checks" / f"diary-{width}.png")
            assert "Nov 7, 2025" in t.inner_text("#branch-results")
            assert t.evaluate("document.documentElement.scrollWidth<=innerWidth+1"), width
            t.click('#branch-more a[href*="history"]')
            t.wait_for_selector('#event-panel a[href*="branches"]')
            assert "TD branch records" in t.inner_text("#event-panel")
            t.click('#event-panel a[href*="branches"]')
            t.wait_for_selector("#branch-count")
            t.click('#branch-more a[href*="#q="]')
            t.wait_for_selector("#results article")
            assert t.input_value("#q")=="Toronto-Dominion Bank (The)"
            t.goto(base+"access/")
            t.wait_for_selector("#places button")
            assert "Riverview" in t.inner_text("#route")
            assert "Planned" in t.text_content("#kind")
            t.fill("#km","12.5")
            t.fill("#minutes","10")
            assert "600 extra km and 8 extra hours" in t.inner_text("#impact")
            t.click('[data-key="teulon"]')
            assert t.input_value("#km")==""
            assert t.input_value("#company")=="access"
            assert "Selkirk" in t.inner_text("#route")
            assert t.evaluate("document.documentElement.scrollWidth<=innerWidth+1"),width
            t.click('[data-key="saint-john"]')
            assert "Westmorland" in t.inner_text("#timeline")
            for key in ["before","after"]:
                t.set_input_files("#"+key,dict(name=key+".txt",mimeType="text/plain",buffer=b"CITY, NB\n001000094 00094-010 EXAMPLE "+key.encode()))
            t.wait_for_selector(".record")
            t.wait_for_function("document.querySelector('#report').textContent.includes('Edited 1')")
            assert "EXAMPLE after" in t.inner_text("#matches")
            t.click("#reset")
            assert t.locator("#find").is_hidden()
            assert t.evaluate("document.documentElement.scrollWidth<=innerWidth+1"),width
        elif k == "foodlicence":
            t.wait_for_selector("article")
            t.fill("#q", "Sydney")
            assert t.locator("#results article").count()
            t.click("#import summary")
            t.set_input_files(
                "#file",
                dict(
                    name="test.csv",
                    mimeType="text/csv",
                    buffer=b"Food licence number,Legal name,Address,Also doing business as,Included establishments\n123,Example,Place,Shop,Depot",
                ),
            )
            t.fill("#federal", "Depot")
            t.get_by_text("Example", exact=True).wait_for()
            t.click("#forget")
            assert not t.locator("#local article").count()
        else:
            t.wait_for_selector("article")
            t.click("#sample")
            t.get_by_text("Identifier listed in", exact=False).first.wait_for()
            t.click("#all")
            t.select_option("#state", "archived")
            t.wait_for_selector(".warn")
            assert "Archived file" in t.inner_text("#results")
        assert t.evaluate("document.documentElement.scrollWidth<=innerWidth+1"), width
        assert not errors, errors
        t.screenshot(path=root / "browser-checks" / f"{width}.png")
        t.close()
    b.close()
server.shutdown()
