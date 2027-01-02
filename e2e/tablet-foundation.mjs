import assert from 'node:assert/strict';
import {chromium,webkit} from 'playwright';
import {createServer} from 'node:http';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
const root=process.cwd();
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml'};
const server=createServer(async(req,res)=>{try{
 const path=resolve(root,'.'+new URL(req.url,'http://localhost').pathname.replace(/\/$/,'/index.html'));
 if(!path.startsWith(root+'/'))throw Error('Path');
 const data=await readFile(path);
 res.writeHead(200,{'Content-Type':mime[extname(path)]||'application/octet-stream'}).end(data);
}catch{res.writeHead(404).end()}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const url='http://127.0.0.1:'+server.address().port;
const engine=process.env.E2E_BROWSER==='webkit'?webkit:chromium;
let browser;
try{
 browser=await engine.launch({executablePath:process.env.E2E_BROWSER_PATH,args:engine===chromium?['--no-sandbox']:[]});
 const page=await browser.newPage({viewport:{width:1180,height:820},hasTouch:true,reducedMotion:'reduce'});
 const errors=[];page.on('pageerror',error=>errors.push(String(error)));
 await page.route('**/*',route=>route.request().url().startsWith(url)?route.continue():route.abort());
 await page.goto(url,{waitUntil:'domcontentloaded'});
 await page.locator('.zephyr-tablet-roll').waitFor();
 const captureDir=process.env.E2E_CAPTURE_DIR;
 if(captureDir)await mkdir(captureDir,{recursive:true});
 async function shot(size){if(captureDir)await page.screenshot({path:resolve(captureDir,engine.name()+'-after-'+size+'.png'),animations:'disabled'})}
 const mode=page.locator('#attackRollMode');const manual=page.locator('#rollModeBtn');
 const states=page.locator('.zephyr-tablet-states'); const selectors=page.locator('.zephyr-tablet-roll button');
 for (const height of [820,760]) {
   await page.setViewportSize({width:1180,height});
   assert.equal(await selectors.count(),4);
   assert.equal(await page.locator('.attack-roll-choice').isVisible(),false);
   assert.equal(await manual.isVisible(),false);
   assert.equal(await states.isVisible(),true);
   assert.match(await states.textContent(),/^États : Aucun$/);
   assert.equal(await page.locator('.cc-turn-effects').isVisible(),false);
   assert.ok((await states.boundingBox()).height>=44);
   const bar=page.locator('#cc-turnbar-standard');
   assert.equal(await bar.getByText('Initiative').count(),0);
   const next=await bar.locator('.cc-turn-next').boundingBox();
   const rest=await bar.locator('.cc-turn-rest:visible').boundingBox();
   assert.ok(next.x>rest.x);
   const characteristics=page.locator('#combatCharacteristics .rpg-ds-characteristic button');
   assert.equal(await characteristics.count(),12);
   for(const button of [...await selectors.all(),...await characteristics.all()]){
     const rect=await button.boundingBox();
     assert.ok(rect.width>=44&&rect.height>=44, '44px touch targets');
   }
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'No horizontal overflow');
   assert.equal(await page.locator('.app > .hud .hudrow .chip:last-child').isVisible(),false);
   await shot('1180x'+height);
 }
 await page.locator('[data-ds-section=powers]').click();
 assert.equal(await page.locator('.rpg-ds-secondary:visible button').count(),2);
 assert.equal(await manual.isVisible(),true);
 await page.locator('.rpg-ds-secondary:visible button').getByText('BINAH',{exact:true}).click();
 assert.equal(await page.locator('#binah').isVisible(),true);
 await page.locator('[data-ds-section=combat]').click();
 assert.equal(await page.locator('.rpg-ds-secondary').isVisible(),false);
 assert.match(await page.locator('[data-nav=combat] img').getAttribute('src'),/actions\/attack\.webp$/);
 const resources=await page.evaluate(()=>CompanionAPI.getState().resources);
 await selectors.nth(1).click();assert.equal(await mode.inputValue(),'adv');
 await selectors.nth(2).click();assert.equal(await mode.inputValue(),'dis');
 await selectors.nth(3).click();assert.equal(await manual.evaluate(e=>e.classList.contains('manual')),true);
 await selectors.nth(0).click();assert.equal(await mode.inputValue(),'normal');
 assert.equal(await manual.evaluate(e=>e.classList.contains('manual')),false);
 assert.deepEqual(await page.evaluate(()=>CompanionAPI.getState().resources),resources);
 await states.click();
 const dlg=page.locator('.cc-compact-effects[open]');
 await dlg.locator('[data-compact-condition="À terre"]').check();
 await dlg.getByRole('button',{name:'Appliquer les états'}).click();
 await page.waitForFunction(()=>document.querySelector('.zephyr-tablet-states').textContent.includes('À terre'));
 await dlg.locator('[data-compact-condition="À terre"]').uncheck();
 await dlg.getByRole('button',{name:'Appliquer les états'}).click();
 await dlg.getByRole('button',{name:'Fermer',exact:true}).click();
 await page.setViewportSize({width:390,height:844});
 await page.locator('body.zephyr-mobile-cockpit').waitFor({state:'attached'});
 assert.equal(await selectors.first().isVisible(),true);
 assert.equal(await mode.isVisible(),false);
 assert.equal(await page.locator('#rollModeBtn').isVisible(),false);
 for(const button of await selectors.all()){const rect=await button.boundingBox();assert.ok(rect.width>=44&&rect.height>=44)}
 assert.equal(await states.isVisible(),false);
 assert.equal(await page.locator('.cc-turn-effects').isVisible(),true);
 await shot('390x844');
 await page.evaluate(()=>scrollTo(0,420));
 await page.locator('.zephyr-mobile-header.is-pinned').waitFor();
 await shot('390x844-scroll');
 await page.setViewportSize({width:1180,height:820});
 await page.locator('body:not(.zephyr-mobile-cockpit)').waitFor({state:'attached'});
 assert.equal(await page.locator('.app > .hud #rollModeBtn').count(),1);
 assert.equal(await selectors.first().isVisible(),true);
 assert.equal(await page.locator('#spellSmiteCard').count(),1);
 assert.deepEqual(errors,[]);
 console.log(engine.name(),'tablet 1180x820/760, native mode/manual toggle, active state summary, no resource mutation, portrait and rotation PASS');
} finally { await browser?.close();server.close(); }
