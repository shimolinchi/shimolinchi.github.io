# /// script
# requires-python = ">=3.10"
# dependencies = ["playwright>=1.49"]
# ///
"""Run 'npm run build' then 'uv run tools/check_site.py' with Google Chrome installed."""

from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import expect, sync_playwright

DIST = Path(__file__).resolve().parents[1] / "dist"
SECTIONS = ("overview", "person", "computer", "notebook", "trophy", "toolrack")
PROJECTS = ("cimi", "agencode", "zip", "deform")


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def check_panel(page, name):
    expect(page.locator(".dock [aria-current]")).to_have_attribute(
        "href", "#" + ("computer" if name in PROJECTS else name)
    )
    if name in PROJECTS:
        expect(page.locator(".project-tour")).to_have_attribute("data-active", name)
        expect(page.locator(".selected-project .project-link")).to_have_attribute("href", "#" + name)
    else:
        expect(page.locator(".project-tour")).to_have_count(0)


def check_dock(page):
    page.locator(".navigation").evaluate("el => Promise.allSettled(el.getAnimations().map(a => a.finished))")
    links = page.locator(".dock a")
    expect(links).to_have_count(len(SECTIONS))
    expect(page.locator(".dock a > svg")).to_have_count(len(SECTIONS))
    assert links.evaluate_all("""items => items.every(link => {
        const box = link.getBoundingClientRect();
        return !link.textContent.trim() && link.title && link.title === link.getAttribute('aria-label')
            && box.width >= 44 && box.height >= 44 && box.left >= 0 && box.right <= innerWidth;
    })""")


def check_download(page):
    link = page.locator("a[download]")
    with page.expect_download() as event:
        link.click()
    disk_file = DIST / event.value.suggested_filename
    assert disk_file.suffix == ".pdf" and disk_file.read_bytes().startswith(b"%PDF-")
    assert event.value.path().read_bytes() == disk_file.read_bytes()


def check_loading(browser, url):
    page = browser.new_page(viewport={"width": 1360, "height": 820}, reduced_motion="reduce")
    files = []
    page.on("request", lambda r: files.append(r.url.rsplit("/", 1)[-1]) if r.url.startswith(url) else None)
    page.goto(url + "#force")
    expect(page.locator(".canvas.is-ready")).to_be_visible(timeout=30000)
    desk = ("character-", "peripherals-", "monitor-v3-", "notebook-", "trophy-")
    assert not any(f.startswith(desk + ("cimi-",)) or f.endswith(".glb") for f in files), files
    assert not {"shenzhen.webp", "screen.webp", "workspace-4k.webp"}.intersection(files)
    page.locator('.dock [href="#overview"]').click()
    expect(page.locator('canvas[data-room="overview"]')).to_be_visible(timeout=30000)
    expect(page.locator(".marker, .lucide-plus")).to_have_count(0)
    assert page.locator(".scene-shortcuts button").evaluate_all(
        "items => items.every(el => getComputedStyle(el).pointerEvents === 'none')"
    )
    assert all(any(f.startswith(model) for f in files) for model in desk), files
    assert "workspace-4k.webp" not in files
    # Pick the seated figure in the 1360 x 820 overview via the mesh itself.
    page.mouse.click(572, 398)
    expect(page).to_have_url(url + "#person")
    page.goto(url + "#computer")
    page.wait_for_function("performance.getEntriesByType('resource').some(r=>r.name.endsWith('workspace-4k.webp'))")
    assert files.count("workspace-4k.webp") == 1
    page.close()


def check_replay(browser, url):
    page = browser.new_page(viewport={"width": 1360, "height": 820}, reduced_motion="reduce")
    sheets = []
    page.on("request", lambda r: sheets.append(r.url) if "cimi-" in r.url else None)
    page.goto(url)
    expect(page.locator(".canvas.is-ready")).to_be_visible(timeout=30000)
    assert not sheets
    page.goto(url + "#cimi")
    check_panel(page, "cimi")
    page.wait_for_function("performance.getEntriesByType('resource').some(r=>r.name.includes('cimi-monitor'))")
    assert all("cimi-monitor" in f for f in sheets)
    expect(page.locator(".capture-actions, .lucide-scan")).to_have_count(0)
    expect(page.locator('.project-link[href="#cimi"]')).to_have_attribute("aria-current", "location")
    page.locator('.rig-link[href="#force"]').click()
    expect(page).to_have_url(url + "#force")
    check_panel(page, "cimi")
    expect(page.locator(".project-tour span")).to_have_text("数采设备")
    page.reload()
    expect(page.locator(".canvas.is-ready")).to_be_visible(timeout=30000)
    expect(page.locator(".rig-link")).to_have_attribute("aria-current", "location")
    expect(page.get_by_text("返回实验台", exact=True)).to_have_count(0)
    page.get_by_role("button", name="采集回放").click()
    replay = page.get_by_role("dialog")
    play = replay.get_by_role("button", name="播放", exact=True)
    expect(play).to_be_enabled()
    expect(replay.get_by_role("button", name="整体视角")).to_have_attribute("aria-pressed", "true")
    assert any("cimi-tracking" in f for f in sheets)
    assert not any("cimi-contact" in f for f in sheets)
    seek = replay.get_by_role("slider")
    seek.fill("17")
    canvas = replay.locator(".ft-viewport canvas")
    expect(canvas).to_be_visible()
    first_view = canvas.evaluate("c => c.toDataURL()")
    replay.get_by_role("button", name="双指特写").click()
    expect(play).to_be_enabled()
    expect(seek).to_have_value("17")
    close_up = canvas.evaluate("c => c.toDataURL()")
    assert first_view != close_up
    page.keyboard.press("ArrowRight")
    expect(seek).to_have_value("18")
    assert canvas.evaluate("c => c.toDataURL()") != close_up
    replay.get_by_role("button", name="下一帧").click()
    expect(replay.get_by_role("button", name="重新播放")).to_be_enabled()
    for width, height in [(390, 844), (320, 568), (568, 320), (812, 375)]:
        page.set_viewport_size({"width": width, "height": height})
        assert replay.evaluate("d => d.scrollWidth <= d.clientWidth && d.scrollHeight <= d.clientHeight")
    page.keyboard.press("Escape")
    expect(replay).to_have_count(0)
    expect(page.locator(".is-rail")).to_be_visible()
    check_panel(page, "cimi")
    expect(page).to_have_url(url + "#force")
    page.locator('.project-link[href="#cimi"]').click()
    expect(page).to_have_url(url + "#cimi")
    page.locator(".rig-link").press("Enter")
    expect(page).to_have_url(url + "#force")
    page.keyboard.press("ArrowRight")
    check_panel(page, "agencode")
    page.close()


def check_desktop(browser, url):
    page = browser.new_page(viewport={"width": 1440, "height": 900}, reduced_motion="reduce", color_scheme="light")
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(url)
    expect(page.locator(".canvas.is-ready canvas")).to_be_visible(timeout=30000)
    check_dock(page)
    check_download(page)
    expect(page.locator('a[href^="mailto:"]')).to_be_visible()
    expect(page.locator(".panel-tools a, .panel-tools button")).to_have_count(2)
    expect(page.locator(".entries li")).to_have_count(2)
    expect(page.locator(".education dt")).to_have_text(["硕士", "本科"])
    expect(page.locator(".hint")).to_have_count(0)
    expect(page.locator("#resume")).not_to_contain_text("arXiv")
    page.set_viewport_size({"width": 914, "height": 780})
    check_dock(page)
    expect(page.locator(".canvas canvas")).to_have_css("width", "914px")
    expect(page.locator(".canvas canvas")).to_have_css("height", "780px")
    page.set_viewport_size({"width": 1440, "height": 900})
    for section in SECTIONS:
        page.locator(f'.dock a[href="#{section}"]').click()
        check_panel(page, section)
        expect(page.locator("#resume p, #resume small, #resume .entry-meta")).to_have_count(0)
        assert page.locator("#resume").evaluate("el => el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight")
    page.locator('.dock [href="#overview"]').click()
    page.get_by_role("button", name="转到后区").click()
    expect(page).to_have_url(url + "#rear")
    expect(page.locator('canvas[data-room="rear"]')).to_be_visible()
    expect(page.locator(".marker, .lucide-plus")).to_have_count(0)
    shortcut = page.locator('[data-destination="cimi"]')
    shortcut.press("Enter")
    expect(page.locator(".selected-project .project-link")).to_be_focused()
    for project in (*PROJECTS[1:], "cimi"):
        page.keyboard.press("ArrowRight")
        check_panel(page, project)
        expect(page.locator(".selected-project .project-link")).to_be_focused()
    page.keyboard.press("ArrowLeft")
    check_panel(page, "deform")
    page.locator(".theme-toggle").focus()
    page.keyboard.press("ArrowRight")
    check_panel(page, "deform")
    page.keyboard.press("Enter")
    expect(page.locator("html")).to_have_attribute("data-theme", "dark")
    size = page.evaluate("history.length")
    page.go_back()
    check_panel(page, "cimi")
    page.go_forward()
    check_panel(page, "deform")
    page.reload()
    check_panel(page, "deform")
    assert page.evaluate("history.length") == size
    for name in ("notebook", "zip", "person", "cimi"):
        page.goto(url + "#" + name)
        page.reload()
        check_panel(page, name)
        expect(page).to_have_url(url + "#" + name)
    assert not errors, errors
    page.close()


def check_touch(browser, url):
    # In a portrait overview, these taps fall between the fingers of each hand.
    page = browser.new_page(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True,
                            reduced_motion="reduce")
    for x, y, project in [(111, 169, "deform"), (280, 157, "zip")]:
        page.goto(url + "#overview")
        expect(page.locator('.canvas.is-ready canvas[data-room="overview"]')).to_be_visible(timeout=30000)
        page.touchscreen.tap(x, y)
        expect(page).to_have_url(url + "#" + project)
        check_panel(page, project)
    page.close()

    page = browser.new_page(viewport={"width": 568, "height": 320}, is_mobile=True, has_touch=True)
    page.goto(url + "#computer")
    page.locator('.project-link[href="#agencode"]').tap()
    page.get_by_label("收起简历").tap()
    page.get_by_label("下一个项目").tap()
    check_panel(page, "zip")
    expect(page.locator("#resume")).to_be_hidden()
    expect(page.locator(".canvas.is-ready canvas")).to_be_visible(timeout=30000)
    for width, height in [(390, 844), (320, 568), (568, 320)]:
        page.set_viewport_size({"width": width, "height": height})
        check_dock(page)
        page.goto(url + "#deform")
        name = page.locator(".project-tour span")
        expect(name).to_be_visible()
        expect(name).to_have_text("DeformableDexGrasp")
        page.locator(".toolbar").evaluate("el => Promise.allSettled(el.getAnimations().map(a => a.finished))")
        assert name.evaluate("el => el.scrollWidth <= el.clientWidth && el.getBoundingClientRect().left >= 0"), width
        page.get_by_label("显示简历").tap()
        expect(page.locator(".selected-project .project-link")).to_be_in_viewport()
        expect(page.get_by_label("全屏阅读", exact=True)).to_have_count(0)
        assert page.locator("#resume").evaluate("el => el.scrollWidth <= el.clientWidth")
        page.get_by_label("收起简历").tap()
        page.get_by_label("下一个项目").tap()
        check_panel(page, "cimi")
        expect(page.locator("#resume")).to_be_hidden()
        page.get_by_label("显示简历").tap()
        page.locator(".rig-link").tap()
        expect(page).to_have_url(url + "#force")
        page.locator('.project-link[href="#cimi"]').tap()
        expect(page).to_have_url(url + "#cimi")
        page.get_by_label("收起简历").tap()
    page.close()


def run(url):
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel="chrome")
        print("Chrome", browser.version)
        check_loading(browser, url)
        check_desktop(browser, url)
        check_replay(browser, url)
        check_touch(browser, url)
        page = browser.new_page(java_script_enabled=False)
        page.goto(url)
        check_download(page)
        expect(page.locator('a[href^="mailto:"]')).to_be_visible()
        browser.close()
        fallback = pw.chromium.launch(channel="chrome", args=["--disable-webgl"])
        page = fallback.new_page()
        page.goto(url + "#force")
        expect(page.get_by_text("静态预览")).to_be_visible(timeout=15000)
        check_panel(page, "cimi")
        expect(page.locator(".selected-project .project-link")).to_be_in_viewport(ratio=1)
        page.locator('.dock [href="#notebook"]').click()
        check_panel(page, "notebook")
        check_download(page)
        page.locator('.dock [href="#overview"]').click()
        expect(page.locator('.contact a[href^="mailto:"]')).to_be_visible()
        fallback.close()
        print("Navigation, focus, touch, history, download and fallback checks passed.")


if __name__ == "__main__":
    assert (DIST / "index.html").is_file(), "Run npm run build first."
    with ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=DIST)) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        try:
            run(f"http://127.0.0.1:{server.server_port}/")
        finally:
            server.shutdown()
