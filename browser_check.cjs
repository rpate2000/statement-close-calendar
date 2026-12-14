const { chromium }=require('playwright');
const assert=require('node:assert/strict');
const {readFile}=require('node:fs/promises');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox']});
 try{
 const page=await browser.newPage({viewport:{width:390,height:800},reducedMotion:'reduce',acceptDownloads:true});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('file://'+require('node:path').join(__dirname,'index.html'));
 const summary=async()=>page.locator('#summary').textContent();
 console.log(await summary());
 assert.match(await summary(),/2688 account-days/);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390);
 assert.equal(await page.locator('td.hot').first().evaluate(el=>getComputedStyle(el).animationName),'none');
 await page.locator('#t').focus();await page.keyboard.press('Home');
 await page.locator('#bank').selectOption('1');await page.locator('#cur').selectOption('0');
 await page.locator('#tier').selectOption('0');await page.locator('#w').selectOption('7');
 await page.locator('#eps').fill('700');
 console.log(await summary());
 assert.match(await summary(),/28 account-days/);
 const download=page.waitForEvent('download');await page.locator('#csv').click();
 const body=await readFile(await (await download).path(),'utf8');
 assert.equal(body.trim().split('\n').length,29);assert.equal((body.match(/,(missing|conflict|prior|break),/g)||[]).length,Number((await summary()).match(/(\d+) exceptions/)[1]));
 await page.locator('#reset').click();assert.match(await summary(),/2688 account-days/);
 await page.setViewportSize({width:1440,height:1000});await page.screenshot({path:'/tmp/statement-close-desktop.png'});
 assert.deepEqual(errors,[]);
 console.log('Mobile, keyboard, reduced motion, combined scenario, CSV parity, reset and desktop passed');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
