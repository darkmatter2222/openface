"""Capture real dashboard assets with local fixtures. No running node required."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(os.environ.get("OPENFACE_REPO", Path.cwd())).resolve()
OUT = Path(__file__).resolve().parent / "screenshots"
ASSETS = ROOT / "pkg/seeder"
OUT.mkdir(exist_ok=True, parents=True)
BASE = "http://127.0.0.1:9090"
ASSET_PATHS = {
    "/dashboard": "dashboard/index.html",
    "/dashboard/app.css": "dashboard/app.css",
    "/dashboard/app.js": "dashboard/app.js",
    "/logo.png": "logo.png",
}

def capture(browser):
    page = browser.new_page(viewport={"width": 1440, "height": 990}, timezone_id="UTC")
    page.set_default_timeout(5000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    import json
    fixture = json.loads((OUT.parent / "fixture.json").read_text())
    stats, data = fixture["stats"], fixture["data"]

    def route(request):
        url = request.request.url
        path = url.removeprefix(BASE)
        if path in ASSET_PATHS:
            request.fulfill(path=ASSETS / ASSET_PATHS[path], headers={"Content-Security-Policy": "default-src 'none'; connect-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"})
        elif path in ("/api/stats", "/api/dashboard"):
            request.fulfill(json=stats if path == "/api/stats" else data)
        else:
            errors.append("Unexpected request " + url)
            request.abort()

    page.route("**/*", route)
    page.clock.install(time="2026-12-19T04:00:00Z")
    page.clock.pause_at("2026-12-19T04:00:01Z")
    page.goto(BASE + "/dashboard")
    page.wait_for_selector(".cards")
    page.set_default_timeout(4000)

    def shot(name, full=True):
        assert page.evaluate("document.body.scrollWidth <= innerWidth"), name
        page.screenshot(path=OUT / (name + ".png"), full_page=full)

    def tab(name):
        page.locator("nav a", has_text=name).click()
        page.wait_for_function("v=>document.querySelector('h1').innerText===v", arg=name)

    shot("overview")
    page.locator("#layout").click()
    shot("layout", False)
    page.locator("#layout").click()
    page.locator("#settings").click()
    shot("settings", False)
    page.locator("#close").click()
    data["time"] = "2026-12-19T04:00:05Z"
    data["system"].update(cpu_usec=20850000, rios=2715, wios=1145)
    page.evaluate("poll()")
    tab("History")
    page.locator('[data-field="chart"]').select_option("Bars")
    shot("history")
    page.locator('[data-field="chart"]').select_option("Heatmap")
    shot("heatmap", False)
    tab("Files")
    shot("files")
    page.locator('[data-action="pivot"]').click()
    shot("pivot", False)
    page.locator('[data-action="pivot"]').click()
    page.locator('[data-field="status"]').select_option("Partial")
    for item in page.locator('[data-action="trace"]').all():
        item.click()
    for i in range(1, 13):
        data["time"] = "2026-12-19T04:01:%02dZ" % (i * 4)
        for j, torrent in enumerate(data["torrents"][:3]):
            file = torrent["files"][0]
            file["completed"] += (i + j) * 25000000
        page.evaluate("poll()")
    shot("comparison")
    for name in ("Archives", "Network", "Impact", "Badges"):
        tab(name)
        shot(name.lower())
    page.set_viewport_size({"width": 390, "height": 844})
    for name in ("History", "Files", "Network", "Badges", "Impact", "Archives"):
        tab(name)
        assert page.evaluate("document.body.scrollWidth <= innerWidth"), name
    page.locator("nav a").first.click()
    page.wait_for_selector("#modules")
    shot("mobile", False)
    assert not errors, errors


if __name__ == "__main__":
    with sync_playwright() as p:
        capture(p.chromium.launch(executable_path=os.getenv("CHROMIUM_BIN")))
