import assert from 'node:assert/strict';
import {join} from 'node:path';

// Accept an already authenticated Playwright page; the runner owns its credentials.
export async function checkTour(page, imageDirectory) {
 const button=name=>page.getByRole('button',{name,exact:true});
 const panel=page.getByRole('region',{name:'Modo apresentação'});
 const step=n=>panel.getByText('Etapa '+n+' de 14',{exact:true}).waitFor();
 let framesDuringPress;
 const posts=[];
 const observe=req=>{if(req.method()==='POST'&&req.url().includes('/api/demo/'))posts.push(new URL(req.url()).pathname);};
 await page.bringToFront();
 page.on('request',observe);
 try{
  await button('Modo apresentação').click();
  await step(1);assert.ok(await button('Anterior').isDisabled());
  assert.equal(await button('Demonstrar').count(),0);
  for(let i=2;i<=14;i++){
   if(i%2)await page.keyboard.press('ArrowRight');else await button('Próximo').click();
   await step(i);
   if([2,7,10,12,13].includes(i)){
    await page.waitForTimeout(i===12?4500:1500);
    if(imageDirectory)await page.screenshot({path:join(imageDirectory,'apresentacao-etapa-'+i+'.png')});
   }
   if(i===9||i===10){
    for(const material of ['PET','METAL','PAPEL'])await page.locator('.tour-material').filter({hasText:new RegExp('^'+material+'$')}).waitFor({timeout:18000});
    await step(i);
    if(i===10){await button('Repetir etapa').click();framesDuringPress=await sampleFrameTimes(page);}
   }
   if(i===12){
    const canvas=page.locator('canvas').first();
    const extended=await canvas.screenshot();
    await page.keyboard.press('Space');await page.waitForTimeout(750);
    assert.ok(!extended.equals(await canvas.screenshot()),'A retirada precisa reiniciar ao repetir.');
    await step(12);
   }
  }
  assert.ok(await button('Próximo').isDisabled());
  await button('Anterior').click();await step(13);
  await page.keyboard.press('ArrowLeft');await step(12);
  await button('Repetir etapa').click();await step(12);
  await page.keyboard.press('Escape');await button('Demonstrar').waitFor();
  await button('Modo apresentação').click();await step(1);await button('Sair da apresentação').click();
  assert.equal(await panel.count(),0);assert.deepEqual(posts,[]);
  return {steps:14,posts:posts.length,framesDuringPress};
 }finally{page.off('request',observe);}
}
export async function sampleFrameTimes(page) {
 await page.bringToFront();await page.waitForTimeout(900);
 const box=await page.locator('.canvas-wrap canvas').boundingBox();
 await page.mouse.move(box.x+box.width*.55,box.y+box.height*.5);await page.mouse.down();
 const measured=page.evaluate(()=>new Promise(resolve=>{
  const values=[];let prev=performance.now(),start=prev;
  function measure(time){
   if(time>prev)values.push(time-prev);prev=time;
   if(time-start<2500)return requestAnimationFrame(measure);
   values.sort((a,b)=>a-b);resolve({samples:values.length,medianMs:Math.round(values[Math.floor(values.length*.5)]),p95Ms:Math.round(values[Math.floor(values.length*.95)])});
  }
  requestAnimationFrame(measure);
 }));
 try{await page.mouse.move(box.x+box.width*.70,box.y+box.height*.46,{steps:100});return await measured;}
 finally{await page.mouse.up();}
}
