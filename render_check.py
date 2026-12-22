"""Render managed snapshots of the real game in a fresh browser context."""
from test import a,b,shot
a.set_viewport_size({"width":1080,"height":665})
a.evaluate("""async()=>{
 const {Dive}=await import(performance.getEntriesByType('resource').find(e=>e.name.includes('/src/world.ts')).name)
 const bind=Dive.prototype.bind
 Dive.prototype.bind=function(){
   window.d=this; this.renderer.setAnimationLoop(null);return bind.call(this)
 }
 window.btn=id=>document.querySelector('[data-id="'+id+'"]').click()
 btn('new');btn('start');btn('skip')
 window.snap=(x,z,stage,armor,pitch,yaw)=>{
 const s=d.s
 const v=d.wreckModel.position.clone()
 if(stage<0)v.add({x:1,y:1,z:4})
 else v.copy(d.mobs[stage].home).add({x:0,y:0,z:24})
 Object.assign(s,{pos:v.toArray(),yaw,pitch,stage:Math.max(0,stage),armor,hull:100,boarded:armor>=0,unlocked:Math.max(0,stage),sealed:true})
 d.pos.copy(v);d.refit();d.initial=0;d.until=0;d.hunting=-1;d.velocity.set(0,0,0)
 btn('pause');btn('resume')
 d.loop(d.last+16)
 }
 d.initial=0;d.loop(d.last+16)
}""")
shot('start2')
for i in range(-1,4):
 a.evaluate(f"window.snap(0,0,{i},{i},{-.22 if i<0 else -.08},0)")
 shot('scene'+str(i))
print('Scenes rendered')
a.evaluate("btn('pause');btn('home')")
b.close()
