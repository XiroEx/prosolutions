/* Local static server and browser share this foreground process. No live calls. */
const {chromium} = require('playwright');
const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '../../hosting');
const inquiryURL = 'https://us-central1-georgeanthonycrm.cloudfunctions.net/proSolutionsInquiry';
const types = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.jpg':'image/jpeg'};
const server = http.createServer(async (req,res) => {
  try {
    let file = path.join(root,new URL(req.url,'http://localhost').pathname);
    if (!file.startsWith(root + path.sep)) throw Error('path');
    try { if (!(await fs.stat(file)).isFile()) file=path.join(root,'index.html'); }
    catch { file=path.join(root,'index.html'); }
    res.setHeader('Content-Type',types[path.extname(file)] || 'application/octet-stream');
    res.end(await fs.readFile(file));
  } catch { res.writeHead(404).end(); }
});
(async () => {
  let browser;
  try {
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
    const base=`http://localhost:${server.address().port}`;
    browser=await chromium.launch({headless:true,executablePath:process.env.PSL_CHROMIUM_PATH || undefined,args:['--no-sandbox']});
    for (const [route, configured] of [['/quote',false],['/contact',false],['/quote',true]]) {
      const page=await browser.newPage(); const calls=[]; const errors=[]; let rejectPost=false;
      page.on('pageerror',error=>errors.push(error.message));
      await page.route('**/*',async request => {
        const url=request.request().url();
        if (url===inquiryURL) {
          calls.push(request.request().postDataJSON());
          return request.fulfill({status:rejectPost?400:200,contentType:'application/json',body:JSON.stringify({ok:!rejectPost})});
        }
        if (url.startsWith(base)) {
          if (configured && url===base+route) {
            const html=(await fs.readFile(path.join(root,'index.html'),'utf8')).replace('PSL_TURNSTILE_SITE_KEY = ""','PSL_TURNSTILE_SITE_KEY = "mock-site-key"');
            return request.fulfill({contentType:'text/html',body:html});
          }
          return request.continue();
        }
        if (url.startsWith('https://challenges.cloudflare.com/turnstile/')) {
          return request.fulfill({contentType:'text/javascript',body:`window.turnstile={render(el,options){window.widgetOptions=options; options.callback('mock-verified-token'); el.textContent='Mock verification'; return 'widget';},reset(){window.resetCount=(window.resetCount||0)+1;}};`});
        }
        // Every external URL including analytics, videos and old mail endpoints is blocked.
        if (/contact-ldgqw|cloudfunctions.net\/sendmail/.test(url)) errors.push('old endpoint escaped guard');
        return request.abort();
      });
      await page.goto(base+route,{waitUntil:'domcontentloaded'});
      await page.locator('form [name="website"]').waitFor({state:'attached'});
      assert.equal(await page.locator('form [name="website"]').count(),1);
      await page.locator('[name="name"]').fill('Maria Lopez');
      await page.locator('[name="email"]').fill('maria@example.com');
      await page.locator('[name="message"]').fill('Quote <cargo> please');
      for (const key of ['company','phone','origin','destination','timeframe']) {
        const input=page.locator(`[name="${key}"]`);
        if (!await input.count()) continue;
        if (await input.evaluate(el=>el.tagName)==='SELECT') {
          const value=await input.locator('option').evaluateAll(options=>options.find(option=>option.value)?.value);
          await input.selectOption(value);
        } else await input.fill(key==='phone'?'5551234567':'Example');
      }
      const service=page.locator('[name="service"]');
      if (await service.first().evaluate(el=>el.tagName)==='SELECT') {
        const value=await service.first().locator('option').evaluateAll(options=>options.find(option=>option.value)?.value);
        await service.first().selectOption(value);
      } else await service.first().check();
      await page.waitForTimeout(3100);
      if(configured) {
        await page.waitForFunction(()=>window.widgetOptions);
        // Reject first, then retry with a fresh token. React must keep the form usable.
        rejectPost=true;
        await page.locator('button[type="submit"]').click();
        await page.getByText('Something went wrong. Please try again later.').waitFor();
        assert.equal(calls.length,1);
        await page.evaluate(()=>window.widgetOptions.callback('mock-retry-token'));
        rejectPost=false;
      }
      await page.locator('button[type="submit"]').click();
      try { await page.getByText(/Thank you/i).first().waitFor({timeout:10000}); } catch (error) { console.log({calls,errors, text:await page.locator('body').innerText()}); throw error; }
      assert.equal(calls.length,configured?2:1);
      const body=calls.at(-1);
      assert.equal(body.name,'Maria Lopez'); assert.equal(body.message,'Quote <cargo> please');
      assert.equal(body.kind,route==='/quote'?'quote':'contact');
      assert.equal(body.website,''); assert.ok(Date.now()-body.openedAt>=3000);
      assert.equal(body.turnstileToken,configured?'mock-retry-token':'');
      assert.deepEqual(errors,[]);
      await page.close(); console.log(`PASS ${route}, Turnstile ${configured?'configured, rejection and retry':'unset'}: one guarded request, no old mail calls`);
    }
  } finally {
    if(browser) await browser.close();
    await new Promise(resolve=>server.close(resolve));
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
