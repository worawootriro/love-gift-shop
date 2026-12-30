// Run with Node and Playwright, local Chrome and Edge. No external orders.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");
// Set OPERA_EXE to the installed Opera binary to add the optional profiles.
const cases = [
  ["Opera desktop",1440,900,false,"opera"], ["Opera touch",393,852,true,"opera"],
  ["small phone",320,568], ["Android compact",360,800], ["Android large",412,915],
  ["iOS compact",375,667], ["iOS large",430,932], ["in-app short viewport",390,590],
  ["phone landscape",844,390], ["fold outer",344,882], ["fold inner",720,840],
  ["Android tablet",800,1280], ["iPad mini",744,1133], ["iPad landscape",1180,820],
  ["tablet landscape",1280,800], ["iPad Pro",1024,1366], ["split screen",540,720],
  ["touch laptop",1366,768], ["desktop narrow",960,640,false], ["laptop",1366,768,false],
  ["desktop full HD",1920,1080,false], ["desktop wide",2560,1080,false],
  ["Edge laptop",1280,720,false,"msedge"], ["Edge tablet",768,1024,true,"msedge"],
  ["Edge desktop",1536,864,false,"msedge"], ["2D phone",360,640,true,"chrome",true]
];

async function shop(browser,[name,width,height,touch=true,channel="chrome",fallback=false]) {
  const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,
    deviceScaleFactor:touch?2:1,reducedMotion:"reduce"});
  page.setDefaultTimeout(5000);
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  await page.route("**/*",r=>{
    const u=new URL(r.request().url());
    if(u.origin!=="http://localhost:8771")return r.abort();
    const file=path.resolve(__dirname,decodeURIComponent(u.pathname.slice(1))||"index.html");
    if(!file.startsWith(__dirname+path.sep)||!fs.existsSync(file)||(fallback&&file.endsWith("three.min.js")))return r.fulfill({status:404});
    return r.fulfill({path:file});
  });
  const act=async s=>{
    const button=page.locator(s).first();
    await button.evaluate(e=>e.scrollIntoView({block:"center",behavior:"instant"}));
    await button[touch?"tap":"click"]();
  };
  try {
    await page.goto("http://localhost:8771/");
    await page.waitForFunction(twoD=>twoD?!visualizer3D:visualizer3D?.glbBouquet.loaded&&visualizer3D.modelStates.rose==="ready",fallback);
    assert.ok(await page.evaluate(()=>{
      const a=document.querySelector(".hero-copy").getBoundingClientRect(),b=document.querySelector(".hero-image").getBoundingClientRect();
      return document.documentElement.scrollWidth<=innerWidth+1&&(a.bottom<=b.top+1||a.right<=b.left+1);
    }),"hero/overflow");
    if (touch) {
      const small = await page.evaluate(() => [...document.querySelectorAll("a,button,summary,select,input")]
        .filter(el => {
          const r = (el.closest('label.addon-check-row') || el).getBoundingClientRect();
          return r.width && r.height && Math.min(r.width,r.height)<39.9;
        }).map(el => el.className || el.tagName));
      assert.deepEqual(small, [], "touch targets " + small.join(","));
    }
    for(const id of ["builder","presets-section","catalog","more-gifts-section"]){
      const offset = await page.evaluate(key => {
        const section = document.getElementById(key);
        section.scrollIntoView({block:"start",behavior:"instant"});
        return section.getBoundingClientRect().top-document.querySelector(".site-header").getBoundingClientRect().bottom;
      },id);
      assert.ok(offset>=0,id+" hidden by "+(-offset)+"px");
    }
    await page.evaluate(()=>scrollTo({top:0,behavior:"instant"}));
    await act("#festival-nav-dropdown summary");
    assert.ok(await page.locator(".nav-dropdown-menu").isVisible(),"dropdown");
    await act("#festival-nav-dropdown summary");
    await act(".stem-chip");
    const pad=page.locator("#stem-xy-pad");
    await pad.evaluate(e=>e.scrollIntoView({block:"center",behavior:"instant"}));
    await page.waitForTimeout(120);
    const b=await pad.boundingBox();
    const read=()=>page.evaluate(()=>{const {x,y,z}=bouquetState.stems[0];return {x,y,z};});
    const original=await read();
    for(const v of [0.22,0.78]){
      const x=b.x+b.width/2,y=b.y+b.height*v;
      if(touch) await page.touchscreen.tap(x,y);
      else {
        const k=await page.locator("#stem-xy-knob").boundingBox();
        await page.mouse.move(k.x+k.width/2,k.y+k.height/2);
        await page.mouse.down();await page.mouse.move(x,y,{steps:6});await page.mouse.up();
      }
      const moved=await read();
      assert.ok((v<0.5?moved.z<0:moved.z>0)&&moved.y===original.y,"Z/height "+JSON.stringify(moved));
    }
    await pad.press("ArrowRight");
    assert.ok((await read()).x>0,"ArrowRight");
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),"inspector width");
    await act("#btn-close-inspector");
    await act('.sidebar-tab[data-tab="order"]');
    await act("#btn-add-custom-to-cart");
    if(!await page.locator("#cart-dialog").isVisible())await act("#top-price-pill");
    const total=async n=>assert.equal(parseInt(await page.textContent("#cart-total"),10),n);
    await total(69);
    await act('#cart-dialog [data-delivery-mode="postal"]');await total(98);
    await act('[data-cart-action="increase"]');await total(167);
    await act('[data-cart-action="increase"]');await total(207);
    await page.reload();
    assert.equal(await page.evaluate(()=>cartItems[0]?.quantity),3);
    assert.ok((await read()).z>0,"draft depth");
    await act("#top-price-pill");await act('[data-cart-action="remove"]');await total(0);
    assert.deepEqual(errors,[]);
    console.log("PASS",name,width,height);
  } catch(e){
    console.error("FAIL",name,e.message.slice(0,200));process.exitCode=1;
  } finally {await page.close();}
}
(async()=>{
  for(const channel of ["chrome","msedge","opera"]){
    if(channel==="opera"&&!process.env.OPERA_EXE){console.log("SKIP Opera: set OPERA_EXE");continue;}
    const batch=cases.filter(c=>(c[4]||"chrome")===channel&&(!process.argv[2]||c[0].includes(process.argv[2])));
    if(!batch.length)continue;
    const options=channel==="opera"?{executablePath:process.env.OPERA_EXE}:{channel};
    const b=await chromium.launch({...options,args:["--enable-unsafe-swiftshader"]});
    try {for(const c of batch)await shop(b,c);} finally {await b.close();}
  }
})().catch(e=>{console.error(e);process.exitCode=1});