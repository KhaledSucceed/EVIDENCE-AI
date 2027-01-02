"""Rebuild the AIE231 artwork from Studio's six-wheel vehicle with Playwright.

    python -B tools/render_turn_rover.py ../rover-views

Use a new output directory and preview all four WebP images before replacing
the copies in app/Studio/turn. This is an optional art step. Presentation and
offline export use the checked-in renders and require no graphics hardware.
"""
from argparse import ArgumentParser
import base64
from pathlib import Path
import shutil
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
STUDIO = ROOT / "app/Studio"
HTML = """<meta charset="utf-8"><script type="importmap">
{"imports":{"three":"./app/Studio/vendor/three/build/three.module.js",
 "three/addons/":"./app/Studio/vendor/three/examples/jsm/"}}
</script><body></body>"""
SCENE = """async () => {
    const T = await import('three');
    const {rover} = await import('./app/Studio/dive/vehicle.mjs');
    const {lightProbe} = await import('./app/Studio/reef-art.mjs');
    const renderer = new T.WebGLRenderer({alpha:true, antialias:true, preserveDrawingBuffer:true});
    renderer.setClearColor(0,0);
    renderer.toneMapping=T.ACESFilmicToneMapping;
    renderer.toneMappingExposure=1.07;
    renderer.outputColorSpace=T.SRGBColorSpace;
    const scene=new T.Scene(), vehicle=rover(scene,true);
    vehicle.userData.optics.opening.value=0;
    // The dry-bench finish and lighting from cinema.mjs with a soft front fill.
    vehicle.traverse(({material})=>{
        if(material?.color?.getHex()===0xffa112){
            material.color.setHex(0xbc681d);material.metalness=.72;material.roughness=.34;
        }
    });
    lightProbe(renderer,scene);
    scene.environmentIntensity=.56;
    scene.add(new T.HemisphereLight(0xdfffff,0x243449,.61));
    for(const [color,strength,...xyz] of [
        [0xffeed1,2.35,4,8,3],
        [0x76e6ff,5.02,-4,5,-6],
        [0xffb968,1.52,5,1,-2],
        [0xbceff9,.56,-3,1,5]
    ]) {
        const light=new T.DirectionalLight(color,strength);
        light.position.set(...xyz);
        scene.add(light);
    }
    const camera=new T.PerspectiveCamera(35,1,.05,100);
    const top=new T.OrthographicCamera(-2.2,2.2,2.2,-2.2,.01,35);
    top.position.set(0,6,0);
    top.up.set(0,0,1);
    top.lookAt(0,0,0);
    window.shoot=(size,angle=36)=>{
        if(renderer.domElement.width!==size) renderer.setSize(size,size,false);
        const yaw=angle*Math.PI/180, pitch=.315, d=8.60, r=d*Math.cos(pitch);
        camera.position.set(-r*Math.sin(yaw),d*Math.sin(pitch),r*Math.cos(yaw));
        camera.lookAt(0,0,0);
        renderer.render(scene,angle===null ? top : camera);
        return renderer.domElement;
    };
    window.sheet=document.createElement('canvas');
}"""


def serve(route):
    """Only load our local modules. No server or remote assets are needed."""
    path = urlsplit(route.request.url).path.lstrip("/")
    if path == "render.html":
        route.fulfill(content_type="text/html", body=HTML)
        return
    module = (ROOT / path).resolve()
    if module.is_relative_to(STUDIO) and module.suffix in (".js", ".mjs"):
        route.fulfill(content_type="text/javascript", path=module)
    else:
        route.abort()


def render(page, directory):
    def save(name, canvas, quality):
        url = page.evaluate(f"{canvas}.toDataURL('image/webp',{quality})")
        prefix, data = url.split(",", 1)
        if prefix != "data:image/webp;base64":
            raise RuntimeError("Could not encode WebP. Check Chromium's WebGL support.")
        file = directory / f"rover-{name}.webp"
        file.write_bytes(base64.b64decode(data, validate=True))
        print(file, flush=True)

    page.route("**/*", serve)
    page.goto("http://127.0.0.1/render.html")
    page.evaluate(SCENE)
    save("hero", "shoot(1360)", .96)
    save("top", "shoot(640,null)", .94)
    # The cover uses a 6 x 6 grid. The demo only needs the first row.
    page.evaluate("sheet.width=sheet.height=6*480")
    for i in range(36):
        page.evaluate("""i=>sheet.getContext('2d').drawImage(shoot(480,36+i*10),
                            (i%6)*480,Math.floor(i/6)*480)""", i)
        if i == 5:
            page.evaluate("""()=>{
                window.strip=document.createElement('canvas');
                strip.width=sheet.width;
                strip.height=480;
                strip.getContext('2d').drawImage(sheet,0,0);
            }""")
            save("turn", "strip", .92)
    save("spin", "sheet", .86)


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("destination", type=Path)
    parser.add_argument("--executable", default=shutil.which("chromium"))
    args = parser.parse_args()
    args.destination.mkdir(parents=True, exist_ok=False)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=args.executable,
                                     args=["--use-angle=swiftshader"])
        render(browser.new_page(), args.destination)
        browser.close()
