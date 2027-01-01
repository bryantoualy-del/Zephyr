import assert from 'node:assert/strict';
import {chromium,webkit} from 'playwright';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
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
 const page=await browser.newPage({
   viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce'
 });
 const errors=[];
 page.on('pageerror',error=>errors.push(String(error)));
 await page.route('**/*',route=>route.request().url().startsWith(url)?route.continue():route.abort());
 await page.goto(url,{waitUntil:'domcontentloaded'});
 await page.locator('.zephyr-mobile-cockpit').waitFor({state:'attached'});
 const header=page.locator('.zephyr-mobile-header');
 const nav=page.locator('nav.rpg-ds-nav');
 assert.equal(await nav.locator('[data-ds-section]:visible').count(),5);
 assert.match(await nav.locator('[data-nav=combat] img').getAttribute('src'),/actions\/attack\.webp$/);
 const attackTop=await page.locator('#attackBtn').boundingBox();
 const navTop=await nav.boundingBox();
 assert.ok(attackTop.y+attackTop.height<=navTop.y,'Attaquer stays above the fixed navigation at 390 × 844');
 const toggle=page.locator('.zephyr-mobile-characteristics');
 assert.equal(await page.locator('#combatCharacteristics button:not(.zephyr-mobile-characteristics):visible').count(),0);
 await toggle.click();
 assert.equal(await page.locator('#combatCharacteristics .rpg-ds-characteristic button:visible').count(),12);
 await toggle.click();

 const slotSummary=page.locator('.zephyr-mobile-slots summary');
 await slotSummary.click();
 await page.locator('.zephyr-mobile-slots [data-slot-dec="1"]').click();
 await page.waitForFunction(()=>document.querySelector('.zephyr-mobile-slot-totals').textContent.includes('N1 3/4'));
 await page.locator('.zephyr-mobile-slots [data-slot-inc="1"]').click();
 await page.waitForFunction(()=>document.querySelector('.zephyr-mobile-slot-totals').textContent.includes('N1 4/4'));
 await slotSummary.click();

 await page.evaluate(()=>window.scrollTo(0,420));
 await page.locator('.zephyr-mobile-header.is-pinned').waitFor();
 assert.equal(await header.evaluate(el=>Math.round(el.getBoundingClientRect().top)),0);
 assert.equal(await nav.evaluate(el=>getComputedStyle(el).position),'fixed');
 await page.locator('.zephyr-mobile-health-toggle').click();
 assert.equal(await page.locator('#hpMinus').isVisible(),true);
 await page.locator('.zephyr-mobile-health-toggle').click();
 await page.locator('#cc-turnbar-standard .cc-turn-reaction').click();
 assert.equal(await page.locator('.cc-compact-dropdown').isVisible(),true);
 await page.keyboard.press('Escape');
 await nav.locator('[data-nav=arsenal]').click();
 await page.locator('.zephyr-mobile-binah').click();
 assert.equal(await page.locator('#binah').isVisible(),true);
 await nav.locator('[data-nav=combat]').click();

 for (const width of [320,375,390,430]) {
   await page.setViewportSize({width,height:844});
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 }
 await page.setViewportSize({width:1180,height:820});
 await page.locator('body:not(.zephyr-mobile-cockpit)').waitFor();
 assert.equal(await page.locator('.app > .top').count(),1);
 assert.equal(await page.locator('.hud #slotMini1').count(),1);
 assert.equal(await page.locator('.hud #rollModeBtn').count(),1);
 assert.equal(await page.locator('#cc-turnbar-standard .cc-turn-effects').count(),1);
 await page.setViewportSize({width:390,height:844});
 await page.locator('.zephyr-mobile-cockpit').waitFor({state:'attached'});
 assert.equal(await page.locator('#spellSmiteCard').count(),1);
 assert.deepEqual(errors,[]);
 console.log('Mobile portrait layout, slots, reactions, BINAH and landscape restoration verified.');
} finally {
 await browser?.close();
 server.close();
}
