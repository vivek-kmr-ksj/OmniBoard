import assert from 'node:assert/strict';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH});
try{
 const page=await browser.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
 for(const dest of ['overview','labs','labs/pendulum','models','math','board','notebooks','curriculum','classrooms','assistant','progress','settings']){
 await page.goto('http://127.0.0.1:4173/#'+dest);await page.waitForFunction(()=>document.querySelector('main')?.innerText.trim().length>35);
 await page.waitForTimeout(200);assert.doesNotMatch(await page.locator('main').innerText(),/Unable to open/);console.log(dest,await page.title());}
 await page.setViewportSize({width:390,height:844});await page.goto('http://127.0.0.1:4173/#overview');await page.getByText('The simple pendulum',{exact:true}).waitFor();assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.deepEqual(errors,[]);
}finally{await browser.close();}
