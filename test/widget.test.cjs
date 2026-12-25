// node --test test/widget.test.cjs with Playwright available. No live chat requests.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const { chromium } = require('playwright');
const source = fs.readFileSync(path.join(__dirname,'../index.html'), 'utf8');
const origin = 'https://the-csit-vault-chatbot-iale.onrender.com';
const readWidget = page => page.evaluate(() => {
  const host = document.querySelector('#csit-vault-widget');
  const root = host.shadowRoot;
  const panel = root.getElementById('chatPanel');
  const input = root.getElementById('chatInput');
  const box = panel.getBoundingClientRect();
  return {
    keyboard:root.activeElement === input,
    open:!panel.hidden && !panel.inert,
    draft:input.value,
    font:getComputedStyle(panel).fontFamily,
    bg:getComputedStyle(panel).backgroundColor,
    color:getComputedStyle(root.getElementById('launcher')).backgroundColor,
    fits:box.left>=0 && box.top>=0 && box.right<=innerWidth && box.bottom<=innerHeight &&
      root.getElementById('scrollRegion').scrollWidth <= root.getElementById('scrollRegion').clientWidth + 1
  };
});

test('Plus UI chatbot, touch and keyboard',async t=>{
  const browser=await chromium.launch(process.env.CHROME_CHANNEL ? {channel:process.env.CHROME_CHANNEL} : {});
  t.after(()=>browser.close());
  const errors=[];
  for (const [width,height] of [[320,568],[390,844],[844,390],[1366,900]]) {
    const page=await browser.newPage({viewport:{width,height},hasTouch:width<900,isMobile:width<900});
    page.setDefaultTimeout(6000);
    page.on('pageerror',err=>errors.push(err.message));
    const history=[];
    let health=0, release;
    await page.route('**/*',async route=>{
      const req=route.request(),url=req.url();
      if(url==='https://blog.test/')return route.fulfill({contentType:'text/html',body:source.replace('<body>',
        '<body id="mainCont" style="--fontB:Arial,sans-serif;--linkB:#1976d2;--darkU:#035af0;--darkB:#1e1e1e;--contentB:#fffdfc">')});
      if(url===origin+'/health'){
        health++;
        return route.abort('blockedbyclient');
      }
      if(url===origin+'/api/chatbot/ask'){
        const data=req.postDataJSON(); history.push(data);
        if(data.prompt==='quota' && !history.some((m,i)=>m.prompt==='quota' && i<history.length-1))
          return route.fulfill({status:429,json:{success:false,code:'RATE_LIMITED',retryable:true}});
        if(data.prompt==='long')return route.fulfill({json:{success:true,reply:'First line\n'+'Long answer\n'.repeat(80)}});
        if(data.prompt==='offline')return route.abort();
        if(data.prompt==='invalid')return route.fulfill({contentType:'text/html',body:'<html>Unavailable</html>'});
        if(data.prompt==='key')return route.fulfill({status:503,json:{success:false,code:'API_KEY_INVALID',error:'private provider detail'}});
        if(data.prompt==='hold')await new Promise(resolve=>{release=resolve;});
        if(data.prompt==='Where is Cryptography?')return route.fulfill({json:{
          success:true,
          reply:'Here are the matching Cryptography pages on The CSIT Vault.',
          answerSource:'site_and_ai',
          siteSearch:{
            status:'matched',
            coverage:'public_posts_and_pages',
            results:[
              {title:'Cryptography',url:'https://www.dhakalnishan.com.np/p/cryptography.html',excerpt:'Cryptography (5th Semester) resource page on The CSIT Vault.',kind:'page',semester:'5th Semester'},
              {title:'Cryptography Lab Reports <img src=x onerror=alert(1)>',url:'https://www.dhakalnishan.com.np/2025/06/cryptography%20.html',excerpt:'<script>alert(1)</script>Encryption notes and lab reports.',kind:'post',semester:'5th Semester'},
              {title:'Duplicate Cryptography',url:'https://www.dhakalnishan.com.np/p/cryptography.html',excerpt:'Should be deduped.',kind:'page'},
              {title:'Unsafe JS',url:'javascript:alert(1)',excerpt:'Blocked scheme.',kind:'page'},
              {title:'Evil Host',url:'https://evil.example/phish',excerpt:'Blocked domain.',kind:'page'},
              {title:'Insecure HTTP',url:'http://www.dhakalnishan.com.np/p/http.html',excerpt:'Blocked protocol.',kind:'page'}
            ]
          }
        }});
        if(data.prompt==='nomatch')return route.fulfill({json:{
          success:true,reply:'Here is a general answer.',answerSource:'ai_general',
          siteSearch:{status:'no_match',coverage:'public_posts_and_pages',results:[]}
        }});
        if(data.prompt==='unavail')return route.fulfill({json:{
          success:true,reply:'General study answer while search is down.',answerSource:'ai_general',
          siteSearch:{status:'unavailable',coverage:'public_posts_and_pages',results:[]}
        }});
        return route.fulfill({json:{success:true,reply:'**Safe** <img src=x onerror=alert(1)>\n\n\x60\x60\x60js\nx ** 2\n\x60\x60\x60'}});
      }
      return route.abort();
    });
    await page.goto('https://blog.test/');
    assert.equal(health,0);
    const tap=sel=>width<900?page.locator(sel).tap():page.locator(sel).click();
    await tap('#launcher');
    await page.getByText('What are you studying?').waitFor();
    assert.equal(health,0);
    assert.equal(history.length,0);
    const state=await readWidget(page);
    assert(state.open && state.fits && !state.keyboard,JSON.stringify({width,state}));
    assert.equal(state.color,'rgb(25, 118, 210)');
    assert.equal(state.bg,'rgb(255, 253, 252)');
    assert.match(state.font,/Arial/);
    await page.evaluate(()=>document.body.classList.add('drK'));
    assert.equal((await readWidget(page)).bg,'rgb(30, 30, 30)');
    assert.equal((await readWidget(page)).color,'rgb(3, 90, 240)');
    await tap('.prompt-card:first-child');
    await page.locator('.site-results .result-card').first().waitFor();
    assert.equal((await readWidget(page)).keyboard,false);
    assert.equal(await page.locator('.site-results .result-card').count(),2);
    const goLinks=await page.locator('.site-results a.result-go').evaluateAll(els=>els.map(a=>({text:a.textContent,href:a.getAttribute('href'),label:a.getAttribute('aria-label')})));
    assert.deepEqual(goLinks.map(l=>[l.text,l.href]),[
      ['Go','https://www.dhakalnishan.com.np/p/cryptography.html'],
      ['Go','https://www.dhakalnishan.com.np/2025/06/cryptography%20.html']
    ]);
    assert.match(goLinks[0].label,/Go to Cryptography/);
    assert.equal(await page.locator('.assistant img').count(),0);
    assert.equal(await page.locator('.assistant script').count(),0);
    assert.equal((await readWidget(page)).fits,true,'Result cards must not overflow at '+width);
    await tap('#chatInput');
    assert((await readWidget(page)).keyboard);
    await page.locator('#chatInput').fill('Follow up');
    await tap('#closeChat');await tap('#launcher');
    const reopened=await readWidget(page);
    assert(!reopened.keyboard && reopened.draft==='Follow up');
    await tap('#sendButton');
    await page.locator('.assistant pre').waitFor();
    assert.equal(await page.locator('.assistant pre').textContent(),'x ** 2');
    assert.deepEqual(history[1].history.map(m=>m.role),['user','model']);
    assert.equal((await readWidget(page)).keyboard,false);
    await page.locator('#chatInput').fill('quota');
    await page.locator('#chatInput').press('Enter');
    await page.locator('#retryButton').waitFor();
    await page.locator('#chatInput').fill('Next question');
    await tap('#retryButton');await page.locator('.assistant').nth(2).waitFor();
    assert.equal(await page.locator('.message.user').count(),3);
    assert.equal((await readWidget(page)).draft,'Next question');
    await page.locator('#chatInput').fill('nomatch');
    await tap('#sendButton');
    await page.getByText(/No close match found/i).waitFor();
    await page.locator('#chatInput').fill('unavail');
    await tap('#sendButton');
    await page.getByText(/Site search is temporarily unavailable/i).waitFor();
    for(const [prompt,expected,retry] of [['key',/site owner/,false],['invalid',/unexpected/,true],['offline',/Unable to connect/,true]]) {
      await page.locator('#chatInput').fill(prompt);
      await tap('#sendButton');
      await page.locator('#errorNotice').waitFor();
      assert.match(await page.locator('#errorText').textContent(),expected);
      assert.equal(await page.locator('#retryButton').isVisible(),retry);
      assert.equal(await page.locator('.assistant').count(),5);
    }
    await tap('#editButton');
    assert.equal((await readWidget(page)).draft,'offline');
    assert((await readWidget(page)).keyboard);
    await page.locator('#chatInput').fill('hold');
    await Promise.all([page.waitForRequest(req=>req.url().endsWith('/ask')),tap('#sendButton')]);
    await page.locator('#typingIndicator').waitFor();
    await tap('[data-new-chat]');
    release();
    await page.getByText('What are you studying?').waitFor();
    assert.equal(health,0);
    assert(await page.locator('#errorNotice').isHidden());
    assert.equal((await readWidget(page)).keyboard,false);
    assert.equal(await page.locator('.message').count(),0);
    await page.locator('#chatInput').fill('long');
    await tap('#sendButton');
    await page.locator('.assistant').waitFor();
    const firstLine=await page.locator('.assistant').evaluate(a=>a.getBoundingClientRect().top-a.closest('.scroll-region').getBoundingClientRect().top);
    assert(firstLine>=0 && firstLine<=32,'Start of answer at '+firstLine);
    assert.equal(history.at(-1).history.length,0);
    assert.equal(await page.locator('.assistant').count(),1);
    await page.keyboard.press('Escape');
    assert.equal((await readWidget(page)).open,false);
    await page.close();
    console.log('Passed '+width+'x'+height);
  }
  assert.deepEqual(errors,[]);
});
