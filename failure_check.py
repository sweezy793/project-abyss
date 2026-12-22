"""Headless Chromium simulation. Use with Vite on 5173. See README for setup."""
from test import a,b,click
a.evaluate("""async()=>{
 const {Dive}=await import(performance.getEntriesByType('resource').find(e=>e.name.includes('/src/world.ts')).name)
 const bind=Dive.prototype.bind
 Dive.prototype.bind=function(){
   window.d=this
   this.renderer.setAnimationLoop(null)
   this.renderer.render=()=>{}
   return bind.call(this)
 }
 window.tick=(time)=>{for(let i=0;i<time*30;i++)d.loop(d.last+1000/30)}
 window.btn=id=>{const el=document.querySelector('[data-id="'+id+'"]');if(!el)throw Error(id+' unavailable on '+document.querySelector('#ui').className);el.click()}
}""")
click('new')
click('start')
click('skip')
print(a.evaluate("""()=>{
const check=(ok,msg)=>{if(!ok)throw Error(msg+' '+document.querySelector('#ui').className+' '+d.s.pos)}
const page=()=>document.querySelector('#ui').className
d.pos.set(0,-13,-419.8);d.s.pitch=0;d.press('KeyW');tick(.5)
check(d.s.stage===1&&d.hunting===0,'Breach')
let distance=d.pos.distanceTo(d.mobs[0].pos)
tick(1)
check(d.pos.distanceTo(d.mobs[0].pos)<distance-12,'Pursuit')
tick(12)
check(page()==='lost'&&d.s.stage===0&&d.s.hp===100&&d.s.pos[2]===0,'Predator kill')
btn('resume');tick(2);d.pos.copy(d.wreckModel.position);btn('board');tick(3);btn('resume')
d.action('scan');tick(2);const cells=d.s.chart.length
btn('map');document.querySelector('#chart').dispatchEvent(new MouseEvent('click',{clientX:640,clientY:420}));btn('resume')
check(d.s.waypoint.length===3,'Chart pin')
btn('pause');btn('home');btn('continue');tick(.12)
check(d.s.chart.length>=cells&&d.s.waypoint.length===3,'Chart restore')
btn('map');btn('resetpin');btn('resume')
d.action('dash');tick(.12);check(d.trail.visible&&d.velocity.length()>10,'Dash')
d.action('bite');tick(.1);check(d.player.userData.anim.jaw.value>.1,'Mandible')
tick(2);check(!d.boost&&d.velocity.length()<.05,'Stop after dash')
d.damage(500);check(page()==='lost'&&d.s.rebuild&&d.s.armor===-1,'Hull loss')
btn('resume');btn('work');btn('build');btn('resume');tick(.4)
check(d.s.hull===32&&d.s.armor===0,'Rebuild')
btn('pause');btn('home');btn('new');btn('mode2');btn('start');btn('confirm');btn('skip')
d.damage(1000,true)
check(page()==='fatal'&&!localStorage.getItem('pine.abyss.2'),'Permadeath')
return 'Pursuit, survival death, chart, dash, bite, rebuild and Hardcore passed'
}"""))
b.close()
