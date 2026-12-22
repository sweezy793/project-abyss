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
 const page=()=>document.getElementById('ui').className
 const log=[]
 const check=(cond,title)=>{if(!cond)throw Error(title+'  '+JSON.stringify({page:page(),stage:d.s.stage,pos:d.s.pos,text:d.goal().text,hull:d.s.hull,power:d.s.power,metal:d.s.alloy,unlock:d.s.unlocked,range:d.goal().p.distanceTo(d.pos)}))}
 const follow=()=>{if(!d.guide)btn('guide')}
 const wait=(cond,n,msg)=>{for(let i=0;i<n*3&&!cond()&&d.active;i++)tick(1/3);check(cond(),msg)}
 tick(.5);d.action('scan');d.action('bite');d.action('dash')
 check(!d.room&&!d.bite&&!d.sonar&&!d.boost&&!d.s.chart.length,'preboarding')
 check(d.velocity.length()<0.01,'idle motion')
 follow();tick(2);check(Math.abs(d.velocity.length()-2.4)<.01,'Pip swim speed')
 wait(()=>d.pos.distanceTo(d.wreckModel.position)<5,43,'wreck')
 check(d.time>38,'opening swim too fast')
 log.push(['wreck in seconds',d.time])
 btn('board');tick(3);check(page()==='boarded','entry');btn('resume');tick(.3)
 check(d.room&&d.s.hull===28,'broken hull')
 const area=d.s.chart.length;btn('scan');tick(.4);check(d.s.chart.length>area,'sonar')
 btn('map');btn('zoom');btn('resume')
 const followUntil=(cond,n,msg)=>{for(let i=0;i<2*n&&d.active&&!cond();i++){follow();tick(.5)}check(cond(),msg)}
 for(let stage=0;stage<4;stage++){
 if(stage>0)followUntil(()=>d.s.stage===stage,55,'crossing')
 const metal=stage?2+stage:3
 followUntil(()=>d.s.alloy>=metal,45,'metal')
 if(stage>0){
 d.press('KeyF')
 followUntil(()=>d.s.power>=stage+1,85,'feeding')
 d.keys.delete('KeyF')
 }
 btn('work');btn(stage?'build':'repair');btn('resume')
 check(d.s.armor===stage&&d.s.sealed,'upgrade')
 followUntil(()=>d.targetBoss.pos.distanceTo(d.pos)<19,80,'lair')
 if(stage%2===0){
 for(let k=0;k<14&&d.active;k++){follow();btn('scan');tick(2)}
 }else{
 d.press('KeyF');for(let n=0;n<40&&d.active;n++){follow();tick(.5);}d.keys.delete('KeyF')
 }
 check(page()==='clear','boss')
 log.push([d.s.stage,d.s.hull,d.s.rescued.slice(),d.s.chart.length])
 btn('resume')
 }
 followUntil(()=>d.goal().p.distanceTo(d.pos)<15,50,'rescue')
 tick(2);btn('scan');check(page()==='win','ending')
 return log
}"""))
b.close()
