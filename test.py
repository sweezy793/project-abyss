from pathlib import Path
Path("../scratch").mkdir(exist_ok=True)
from playwright.sync_api import sync_playwright
import sys
p=sync_playwright().start()
b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader'])
a=b.new_page(viewport={'width':1280,'height':768})
a.on('pageerror',lambda ex:print(ex))
a.on('console',lambda m:print(m.text[:1800]) if m.type in ('error','warning') else None)
a.goto('http://127.0.0.1:5173',wait_until='networkidle')
def shot(s):
 a.wait_for_timeout(400)
 a.screenshot(path='../scratch/'+s+'.jpg',quality=88)
def click(i):
 a.locator(f'[data-id="{i}"]').click(timeout=20000)
if __name__=='__main__':
 shot('menu')
 click('new')
 shot('select')
 if 'play' in sys.argv:
  click('start')
  click('skip')
  a.wait_for_timeout(1900)
  shot('water')
 else:
  a.set_viewport_size({'width':390,'height':844})
  click('back')
  shot('mobile')
 b.close()
