"""Optional end-to-end check of the live demonstration. No training or device access.

Run from the repository using Python with Playwright, numpy, OpenCV and ONNX
Runtime installed. The models run independently in the browser and on the CPU.
"""

from __future__ import annotations

import argparse
import base64
from functools import partial
import hashlib
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
import re
import threading
from urllib.parse import quote

import cv2 as cv
import numpy as np
import onnxruntime as ort
from playwright.sync_api import Page, expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
MODELS = ROOT / "hardware/training/rgb/models"
ART = ROOT / "app/Studio/dive/inside/scene/art"


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


def require(ok, message):
    if not ok:
        raise ValueError(message)


def slider(page: Page, name: str, value: int):
    page.locator("#" + name).evaluate(
        "(input, v) => { input.value = v; input.dispatchEvent(new Event('input')); }", value
    )


def scores(page: Page):
    expect(page.locator("#export")).to_be_enabled(timeout=90000)
    with page.expect_download() as output:
        page.locator("#export").click()
    result = json.loads(output.value.path().read_bytes())
    raw = np.asarray(result["scores"])
    require(raw.shape == (8, 8) and np.isfinite(raw).all(), "Expected 64 finite scores")
    flags = [
        chr(65 + i) + str(j + 1)
        for i, row in enumerate(raw)
        for j, value in enumerate(row)
        if value >= result["threshold"]
    ]
    require(result["flags"] == flags, "Threshold and exported flags disagree")
    expect(page.locator("#count")).to_have_text(str(len(flags)))
    expect(page.locator("#compact-count")).to_have_text(f"Run {result['run_id']} · {len(flags)}/64 flagged")
    expect(page.locator("#run")).to_contain_text(f"Run {result['run_id']} ·")
    return result


def decode_png(url):
    blob = base64.b64decode(url.split(",", 1)[1])
    return cv.cvtColor(cv.imdecode(np.frombuffer(blob, np.uint8), cv.IMREAD_COLOR), cv.COLOR_BGR2RGB)


def compare(page: Page, result, name, sessions, original=None):
    """Read the exact input pixels via the public inspection UI, without a test hook."""
    page.click("#inspect")
    rgb = decode_png(page.locator(".raw-input canvas").evaluate("c => c.toDataURL('image/png')"))
    expect(page.locator(".score-grid span")).to_have_count(64)
    expect(page.locator(".score-grid .flag")).to_have_count(len(result["flags"]))
    page.click("#close")
    require(rgb.shape == (256, 256, 3), "Unexpected RGB input shape")
    require(hashlib.sha256(rgb.tobytes()).hexdigest() == result["input_sha256"], "Input digest mismatch")
    require(result["model"] == name, "Wrong model in exported result")
    if name not in sessions:
        options = ort.SessionOptions()
        options.intra_op_num_threads = 1
        options.inter_op_num_threads = 1
        sessions[name] = ort.InferenceSession(
            str(MODELS / name), sess_options=options, providers=["CPUExecutionProvider"]
        )
    expected_hash = hashlib.sha256((MODELS / name).read_bytes()).hexdigest()
    require(result["model_sha256"] == expected_hash, "Wrong weights")
    native = sessions[name].run(["pipe"], {"rgb": rgb[None]})[0][0]
    actual = np.asarray(result["scores"])
    diff = abs(actual - native).max()
    require(diff < 5e-5, f"Unexpected browser/native difference {diff}")
    require(np.array_equal(actual >= .68, native.astype(np.float64) >= .68), "Default flags differ")
    line = f"{name} · {result['source']} · {len(result['flags'])} flagged · max score delta {diff:.3g}"
    if original is not None:
        # Compare against the same browser-decoded pixels to separate resize
        # differences from differences between lossy image and video codecs.
        small = cv.resize(original, (512, 512), interpolation=cv.INTER_AREA)
        expected = cv.resize(small, (256, 256), interpolation=cv.INTER_AREA)
        delta = cv.absdiff(rgb, expected)
        require(int(delta.max()) <= 1, "Input preprocessing differs by more than one byte value")
        line += f" · resize max {delta.max()} mean {delta.mean():.5f}"
    print(line, flush=True)


def original_pixels(page: Page, selector: str):
    png = page.locator(selector).evaluate(
        """async thumb => {
          const image = new Image();
          image.src = thumb.style.backgroundImage.slice(5,-2);
          await image.decode();
          const c = document.createElement('canvas');
          c.width = image.naturalWidth;
          c.height = image.naturalHeight;
          c.getContext('2d').drawImage(image, 0, 0);
          return c.toDataURL('image/png');
        }"""
    )
    return decode_png(png)


def check_loading(page: Page, target: str):
    """Hold real fetches until the first taps, then exercise failure and recovery."""
    assets, held = [], []
    page.on("request", lambda req: assets.append(req.url))
    page.route("**/frozen/split.json", lambda route: held.append(route), times=1)
    with page.expect_request("**/frozen/split.json"):
        page.goto(target + "#language", wait_until="domcontentloaded")
    expect(page.locator("#readback")).to_have_attribute("aria-busy", "true")
    page.click("#swap")
    expect(page.locator("#words")).to_have_value("Do not inspect pipe A but inspect pipe B")
    page.click("#reset-text")
    page.click("#arabic")
    expect(page.locator("#words")).to_have_value("حسّن الصورة ومتتبعش الحيطة")
    held.pop().continue_()
    expect(page.locator(".action.avoid strong")).to_have_text("تتبع الحيطة")
    expect(page.locator("#readback")).to_have_attribute("aria-busy", "false")

    page.route("**/record-5064.json", lambda route: held.append(route), times=1)
    with page.expect_request("**/record-5064.json"):
        page.click('nav a[href="#navigation"]')
    for button in ("#cm", "#reset-sensors", "[data-info=nav-details]"):
        expect(page.locator(button)).to_be_disabled()
    held.pop().continue_()
    expect(page.locator("#cm")).to_be_enabled()
    page.click("#cm")
    expect(page.locator("#turn")).to_have_text("Sharp right")

    page.route("**/frozen/split.json", lambda route: route.abort(), times=1)
    page.click('nav a[href="#language"]')
    page.reload(wait_until="domcontentloaded")
    expect(page.locator("#notice")).to_be_visible()
    page.fill("#words", "Do not inspect pipe B but inspect pipe A")
    page.click("#retry")
    expect(page.locator("#notice")).to_be_hidden()
    expect(page.locator(".action.avoid strong")).to_have_text("inspect pipe b")
    expect(page.locator(".action.want strong")).to_have_text("inspect pipe a")
    page.route("**/browser-inference.mjs", lambda route: route.abort(), times=1)
    page.reload(wait_until="domcontentloaded")
    expect(page.locator("#notice")).to_be_visible()
    page.click("#conflict")
    page.click("#retry")
    expect(page.locator("#review-text")).to_contain_text("Clarification needed")
    expect(page.locator("#notice")).to_be_hidden()
    require(not any(url.endswith((".wasm", ".onnx")) for url in assets), "Unexpected vision download")
    print("Early input, delayed sensors, retry and lightweight course tabs passed.")


def check_tour(page: Page):
    page.set_viewport_size({"width": 390, "height": 664})
    page.click("#guide")
    page.click("#start-tour")
    expect(page.locator("#previous")).to_be_disabled()
    expect(page.locator("#compact-count")).to_be_in_viewport()
    expect(page.locator("#high")).to_be_in_viewport()
    page.click("#next")
    expect(page.locator("#tour-step")).to_contain_text("Navigation")
    expect(page.locator("#cm")).to_be_in_viewport()
    expect(page.locator("#glance-turn")).to_have_text("Move forward · 72.8%")
    page.click("#cm")
    expect(page.locator("#glance-turn")).to_contain_text("Sharp right")
    expect(page.locator("#glance-label")).to_contain_text("No label")
    page.click("#next")
    expect(page.locator("#tour-step")).to_contain_text("Language")
    page.click("#swap")
    expect(page.locator(".action.avoid strong")).to_have_text("inspect pipe a")
    expect(page.locator(".action.avoid strong")).to_be_in_viewport()
    page.click("#previous")
    expect(page.locator("#turn")).to_have_text("Sharp right")
    page.click("#next")
    expect(page.locator(".action.avoid strong")).to_have_text("inspect pipe a")
    page.click("#conflict")
    expect(page.locator("#review-text")).to_contain_text("Clarification needed")
    page.click("#next")
    expect(page.locator("#info-title")).to_have_text("One question to take away")
    page.click("#close")
    page.click("#guide")
    page.click("#start-tour")
    expect(page.locator("#pipe")).to_be_visible()
    page.click("#exit-tour")
    expect(page.locator("#guide")).to_be_visible()
    page.set_viewport_size({"width": 1366, "height": 768})
    print("Phone walkthrough, back, finish, exit and state preservation passed.")


def check(page: Page):
    sessions = {}
    both, single = "atto-both.onnx", "atto.onnx"
    first = scores(page)
    require(first["threshold"] == .68 and first["haze_percent"] == 0, "Unexpected defaults")
    compare(page, first, both, sessions, original_pixels(page, "#pipe-thumb"))
    page.locator("#stage").click(position={"x": 20, "y": 20})
    expect(page.locator("#tile-name")).to_have_text("Tile A1")
    page.locator("#stage").press("ArrowRight")
    expect(page.locator("#tile-name")).to_have_text("Tile A2")
    page.click("#overlay-toggle")
    expect(page.locator("#instant")).to_be_hidden()
    page.click("#overlay-toggle")
    page.click("#high")
    high = scores(page)
    require(high["threshold"] == .90 and len(high["flags"]) < len(first["flags"]), "Unexpected high cutoff")
    require(high["run_id"] == first["run_id"] and high["scores"] == first["scores"], "Cutoff reran model")
    slider(page, "threshold", 0)
    low = scores(page)
    require(low["flags"] and len(low["flags"]) == 64, "At zero all scores should flag")
    for key in ("scores", "input_sha256", "inference_ms"):
        require(low[key] == first[key], "Threshold change replaced the model output")
    page.click("#default")
    slider(page, "haze", 20)
    slider(page, "haze", 70)
    mist = scores(page)
    require(mist["run_id"] > first["run_id"], "Missing new run after changing pixels")
    require(mist["haze_percent"] == 70 and mist["scores"] != first["scores"], "Haze failed to rerun")
    compare(page, mist, both, sessions)
    page.click("#mist")
    strong_haze = scores(page)
    require(strong_haze["haze_percent"] == 80 and strong_haze["run_id"] > mist["run_id"],
            "Haze shortcut failed to run an edited frame")
    compare(page, strong_haze, both, sessions)
    page.click("#clear")
    page.click("[data-sample=rover]")
    rover = scores(page)
    require(rover["input_sha256"] != first["input_sha256"], "Stale input after source change")
    compare(page, rover, both, sessions, original_pixels(page, "#rover-thumb"))
    page.select_option("#model", "atto")
    compare(page, scores(page), single, sessions)
    page.set_input_files("#file", ART / "seam.webp")
    local = scores(page)
    require(local["source"] == "local image" and local["input_sha256"] == first["input_sha256"],
            "Local file was not processed as the matching sample")
    compare(page, local, single, sessions)
    page.set_input_files("#file", {"name": "bad.jpg", "mimeType": "image/jpeg", "buffer": b"bad"})
    expect(page.locator("#notice")).to_be_visible()
    require(scores(page)["scores"] == local["scores"], "Bad input replaced a working frame")
    page.click("[data-sample=pipe]")
    page.select_option("#model", "atto-both")
    expect(page.locator("#notice")).to_be_hidden()
    require(scores(page)["scores"] == first["scores"], "Failed to return to the default input")
    if page.locator("#photos").is_visible():
        for i, number in enumerate(("160", "434", "449")):
            page.click("#photos")
            page.locator(".photos button").nth(i).click()
            photo = scores(page)
            require(photo["source"] == "Lpipe " + number, "Wrong photo")
            compare(page, photo, both, sessions, original_pixels(page, "#photo-thumb") if i == 0 else None)
            page.click("#inspect")
            expect(page.locator(".reference img")).to_have_count(1 if i == 0 else 0)
            page.click("#close")
    # Reproduce pressing Play on a short phone after scrolling down to the controls.
    page.set_viewport_size({"width": 390, "height": 664})
    page.locator("#play").evaluate("button => button.scrollIntoView({block:'start'})")
    expect(page.locator("#stage")).not_to_be_in_viewport()
    page.click("#play")
    expect(page.locator("#vision-status")).to_have_text("Live video inference", timeout=30000)
    expect(page.locator("#stage video")).to_have_count(1)
    expect(page.locator("#stage")).to_be_in_viewport(ratio=.95)
    # Wait for a scored frame at least one second into the four-second clip.
    expect(page.locator("#clock")).to_have_text(re.compile(r"^[1-4]\.\d{2} s$"), timeout=15000)
    expect(page.locator("#notice")).to_be_hidden()
    page.click("#play")
    page.set_viewport_size({"width": 1366, "height": 768})
    paused = scores(page)
    compare(page, paused, both, sessions)
    require(paused["video_seconds"] is not None, "Expected video time")
    page.click("#play")
    expect(page.locator("#vision-status")).to_have_text("Live video inference", timeout=30000)
    page.click("#high")
    expect(page.locator("#vision-status")).to_have_text("Frame paused")
    held = scores(page)
    page.click("#default")
    restored = scores(page)
    require(held["threshold"] == .90 and restored["threshold"] == .68, "Wrong clip threshold")
    for key in ("video_seconds", "run_id", "scores", "input_sha256"):
        require(held[key] == restored[key], "Threshold failed to hold the displayed clip frame")
    slider(page, "timeline", 2)
    sought = scores(page)
    require(abs(sought["video_seconds"] - 2) < .05, "Seek did not move to the requested time")
    compare(page, sought, both, sessions)
    page.set_input_files("#file", ROOT / "app/Studio/demo/descent-540p.mp4")
    expect(page.locator("#scene-label")).to_have_text("Local video", timeout=30000)
    expect(page.locator("#stage video")).to_have_count(1)
    local_clip = scores(page)
    require(local_clip["source"] == "local video" and local_clip["video_seconds"] == 0, "Wrong local clip")
    compare(page, local_clip, both, sessions)
    page.click("[data-sample=pipe]")
    expect(page.locator("#stage video")).to_have_count(0)
    require(scores(page)["input_sha256"] == first["input_sha256"], "Video leaked into the still image")
    page.click('nav a[href="#navigation"]')
    expect(page.locator("#turn")).to_have_text("Move forward")
    expect(page.locator("#bars .high output")).to_have_text("72.8%")
    page.click("#cm")
    expect(page.locator("#turn")).to_have_text("Sharp right")
    expect(page.locator("#known-label")).to_contain_text("No label")
    page.click("[data-info=nav-details]")
    expect(page.locator(".hidden-grid span")).to_have_count(12)
    page.click("#close")
    page.click("#reset-sensors")
    expect(page.locator("#turn")).to_have_text("Move forward")
    page.click('nav a[href="#language"]')
    expect(page.locator(".action.want strong")).to_have_text("inspect pipe a")
    page.click("#swap")
    expect(page.locator(".action.avoid strong")).to_have_text("inspect pipe a")
    expect(page.locator(".action.want strong")).to_have_text("inspect pipe b")
    page.click("#arabic")
    expect(page.locator(".action.avoid strong")).to_have_text("تتبع الحيطة")
    page.click("#conflict")
    expect(page.locator("#review-text")).to_contain_text("Clarification needed")
    page.fill("#words", "<script>")
    expect(page.locator("#readback")).to_be_empty()
    page.click("#reset-text")
    for section in ("language", "navigation", "pipe"):
        page.click(f'nav a[href="#{section}"]')
        for width in (320, 390, 768, 912, 1366):
            page.set_viewport_size({"width": width, "height": 844})
            require(page.evaluate("document.documentElement.scrollWidth <= innerWidth"), f"Overflow at {width}")
    page.click("#guide")
    expect(page.locator("#info-title")).to_have_text("Presenter guide")
    page.keyboard.press("Escape")
    check_tour(page)
    page.click("#method")
    page.click("#credits")
    for details in page.locator("details").all():
        details.locator("summary").click()
        expect(details.locator("pre")).to_have_attribute("data-loaded", "yes", timeout=15000)
        details.locator("summary").click()
    page.click("#close")
    print("Navigation, language, video, export, invalid inputs, licenses and responsive widths passed.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--offline", type=Path, help="Verify a single HTML export instead of the checkout")
    parser.add_argument("--file", action="store_true", help="Open the offline file directly, without HTTP")
    parser.add_argument("--browser", choices=["chromium", "firefox", "webkit"], default="chromium")
    parser.add_argument("--executable", help="Optional path to a local browser executable")
    args = parser.parse_args()
    if args.file and not args.offline:
        parser.error("--file requires --offline")
    root = args.offline.resolve().parent if args.offline else ROOT
    with ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=str(root))) as server:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        origin = f"http://127.0.0.1:{server.server_port}/"
        target = origin + (quote(args.offline.resolve().name) if args.offline else "DEMO.html")
        if args.file:
            target = args.offline.resolve().as_uri()
        with sync_playwright() as playwright:
            browser = getattr(playwright, args.browser).launch(executable_path=args.executable)
            page = browser.new_page(viewport={"width": 1366, "height": 768}, accept_downloads=True,
                                    service_workers="block")
            errors, requests = [], []
            if not args.offline:
                cold = browser.new_page(service_workers="block")
                cold.on("pageerror", lambda error: errors.append(str(error)))
                cold.on("request", lambda req: requests.append((req.method, req.url)))
                check_loading(cold, target)
                cold.close()
            page.on("pageerror", lambda error: errors.append(str(error)))
            page.on("request", lambda req: requests.append((req.method, req.url)))
            # Playwright's WebKit offline switch blocks even file: and blob:
            # URLs. Only allow the initial document and in-memory resources.
            def offline_only(route):
                req = route.request
                if req.url.startswith(("blob:", "data:")) or (req.method == "GET" and req.url == target):
                    route.continue_()
                else:
                    route.abort()

            if args.offline:
                page.context.route("**/*", offline_only)
            if args.file and args.browser != "webkit":
                page.context.set_offline(True)
            page.goto(target, wait_until="commit")
            if args.offline and not args.file and args.browser != "webkit":
                page.context.set_offline(True)
            page.wait_for_load_state("domcontentloaded")
            check(page)
            require(not errors, errors)
            for method, url in requests:
                if url.startswith(("data:", "blob:")):
                    continue
                require(method == "GET" and (url == target if args.offline else url.startswith(origin)),
                        f"Unexpected request {method} {url[:100]}")
            browser.close()
        server.shutdown()


if __name__ == "__main__":
    main()
