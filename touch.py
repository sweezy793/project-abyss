from pathlib import Path
Path("../scratch").mkdir(exist_ok=True)
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader'])
 a=b.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)
 a.on('pageerror',lambda e:print(e))
 a.on('console',lambda m:print(m.text[:1000]) if m.type=='error' else None)
 a.goto('http://127.0.0.1:3000/',wait_until='networkidle')
 def tap(i):
  a.locator(f'[data-id="{i}"]').last.tap(timeout=30000)
 def shot(i):
  a.wait_for_timeout(300)
  a.screenshot(path='../scratch/'+i+'.jpg',quality=86)
 shot('mobile')
 tap('new')
 tap('fish2')
 tap('mode0')
 tap('start')
 shot('intro')
 tap('skip')
 a.wait_for_timeout(700)
 shot('phone')
 assert a.locator('[data-id="scan"]').count()==0
 assert a.locator('[data-id="bite"]').count()==0
 assert a.locator('[data-id="map"]').count()==0
 tap('pause')
 tap('home')
 # Load a boarded fixture in an isolated test profile.
 a.evaluate("""()=>{
 let key="pine.abyss.2",s=JSON.parse(localStorage.getItem(key))
 Object.assign(s,{pos:[16,-34,-96],armor:0,boarded:true,hull:28})
 localStorage.setItem(key,JSON.stringify(s))
 }""")
 tap('continue')
 tap('scan')
 tap('map')
 shot('chart')
 tap('zoom')
 tap('resume')
 tap('view')
 a.set_viewport_size({'width':844,'height':390})
 shot('landscape')
 tap('work')
 shot('phonework')
 tap('resume')
 tap('pause')
 tap('home')
 a.set_viewport_size({'width':820,'height':1100})
 shot('tablet')
 tap('continue')
 a.wait_for_timeout(500)
 shot('tabplay')
 print(a.locator('#inv').inner_text())
