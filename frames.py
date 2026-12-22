"""Check all four illustrated prologue frames for each species on the production build."""
from pathlib import Path
from playwright.sync_api import sync_playwright

out = Path("../scratch")
out.mkdir(exist_ok=True)
errors = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox','--enable-unsafe-swiftshader'])
    for fish, (width,height) in enumerate([(1280,768),(390,844),(844,390)]):
        page = b.new_page(viewport={'width':width, 'height':height}, is_mobile=fish>0, has_touch=fish>0)
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto('http://127.0.0.1:3000/', wait_until='networkidle')
        def press(key):
            button = page.locator(f'[data-id="{key}"]')
            button.tap(timeout=90000) if fish else button.click(timeout=90000)
        press('new')
        press(f'fish{fish}')
        press('start')
        for i in range(4):
            panel = page.locator(f'.reel[data-frame="{i}"]')
            panel.wait_for(timeout=3000)
            assert panel.evaluate("""async el=>{
                let img = new Image()
                img.src = getComputedStyle(el).backgroundImage.slice(5,-2)
                await img.decode()
                return img.naturalWidth > 1600 && el.getAnimations().length === 0
            }""")
            assert page.locator('.letter p, .storyBar button, .reel').evaluate_all("""els=>els.every(el=>{
                const r=el.getBoundingClientRect()
                return r.top>=-1 && r.bottom<=innerHeight+1 && r.left>=-1 && r.right<=innerWidth+1
            })""")
            page.screenshot(path=out/f'still-{fish}-{i}.jpg', quality=89)
            if i<3:
                press('next')
        if fish == 2:
            press('next')
            page.locator('[data-id="pause"]').wait_for(state="attached", timeout=90000)
        print("Verified opening", fish, width, height)
        page.close()
    b.close()
assert not errors, errors
