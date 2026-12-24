import {chromium} from 'playwright';
import {pathToFileURL} from 'node:url';
import path from 'node:path';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
const browser=await chromium.launch(),results=[];
try{for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
 const page=await browser.newPage({viewport,offline:true});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.clock.install();const localized=pathToFileURL(path.resolve('dist/index.html'));localized.searchParams.set('lang','zh');await page.goto(localized.href);await page.clock.runFor(100);await page.evaluate(()=>document.fonts.ready);
 const label=await page.evaluate(()=>{const title=[...document.querySelectorAll('h1,h2')].find(n=>n.getClientRects().length&&n.textContent.trim());title.dataset.fontProbe='true';return title.textContent;});
 const cdp=await page.context().newCDPSession(page);await cdp.send('DOM.enable');await cdp.send('CSS.enable');const {root}=await cdp.send('DOM.getDocument');const {nodeId}=await cdp.send('DOM.querySelector',{nodeId:root.nodeId,selector:'[data-font-probe=true]'});
 let fonts=[];for(let i=0;i<10;i++){({fonts}=await cdp.send('CSS.getPlatformFontsForNode',{nodeId}));if(fonts.some(f=>f.isCustomFont&&/Noto Serif TC/i.test(f.familyName)))break;await page.clock.runFor(32);await page.evaluate(()=>document.fonts.ready);}
 assert(fonts.some(f=>f.isCustomFont&&/Noto Serif TC/i.test(f.familyName)),JSON.stringify({label,fonts}));
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.deepEqual(errors,[]);
 await page.screenshot({path:`reports/font-${viewport.width}.png`,animations:'disabled'});results.push({viewport,label,fonts,errors});await page.close();
}await fs.writeFile('reports/font-checks.json',JSON.stringify({passed:true,results},null,2));console.log('PASS actual embedded Chinese font, offline title rendering and mobile width.');}finally{await browser.close();}
