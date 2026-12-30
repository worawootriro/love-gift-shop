const {chromium}=require("playwright"),fs=require("fs"),path=require("path"),assert=require("node:assert/strict");
(async()=>{const browser=await chromium.launch({channel:"chrome",args:["--enable-unsafe-swiftshader"]});
try {
  const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:"reduce"});
  const root=__dirname,errors=[];
  p.on("pageerror",e=>errors.push(e.message));
  let fallback=false;
  await p.route("**/*",r=>{
    const url=new URL(r.request().url()), name=decodeURIComponent(url.pathname.slice(1))||"index.html";
    const file=path.resolve(root,name);
    if(url.origin!=="http://localhost:8771"||!file.startsWith(root+path.sep)||!fs.existsSync(file)||(fallback&&name.endsWith("meshopt_decoder.js")))return r.abort();
    return r.fulfill({path:file});
  });
  p.setDefaultTimeout(10000);
  await p.goto("http://localhost:8771/");
  const ready=()=>p.waitForFunction(()=>visualizer3D?.glbBouquet.loaded && bouquetState.stems.every(s=>visualizer3D.modelStates[s.type]==="ready"));
  await ready();
  assert.ok(await p.evaluate(()=>performance.getEntriesByType("resource").some(x=>x.name.includes("/assets/models/packed/flower-rose.glb"))));
  const missingImages=await p.evaluate(async()=>{
    const images=Array.from(document.images).filter(img=>img.getAttribute("src"));
    return (await Promise.all(images.map(async img=>{
      img.loading="eager";
      try { await img.decode();return null; } catch { return img.getAttribute("src"); }
    }))).filter(Boolean);
  });
  assert.deepEqual(missingImages,[]);
  const tap=async s=>{const a=p.locator(s).first();await a.evaluate(el=>el.scrollIntoView({block:"center",behavior:"instant"}));await a.tap()};
  const price=()=>p.evaluate(()=>calculatePrice());
  await tap("[data-tab=card]");
  await tap("#addon-card-checkbox");
  const input=p.locator("#card-message-input");
  await input.fill("hi");await input.fill("");assert.equal(await price(),79);
  await input.fill("hi");
  await p.reload();await ready();await tap("[data-tab=card]");await input.fill("");assert.equal(await price(),79);
  await input.fill("test");await tap("#addon-led-checkbox");
  assert.equal(await price(),89);
  for(const n of [39,69,89,128]){
    await tap("[data-tab=presets]");
    await tap('[data-budget="'+n+'"]');
    assert.equal(await price(),n);
    assert.ok((await p.textContent("#global-toast")).includes(String(n)));
    assert.equal(await input.inputValue(),"test");
    await p.evaluate(()=>undoBouquet());assert.equal(await price(),89);
    console.log("budget & undo",n);
  }
  for (const type of await p.evaluate(()=>Object.keys(flowerDefinitions))){
    await p.evaluate(type=>{
      for(const k of Object.keys(bouquetState.counts))bouquetState.counts[k]=+(k===type||type==="eucalyptus"&&k==="rose");
      bouquetState.stems=[];rebuildStems();updateBouquet();
    },type);
    await ready();
    const count=await p.evaluate(type=>{const i=bouquetState.stems.findIndex(s=>s.type===type);let n=0;visualizer3D.stemsGroup.children[i].traverse(m=>{if(m.isMesh)n++});return n},type);
    console.log(type,count);assert.ok(count>0);
  }
  fallback=true;await p.reload();await ready();
  assert.ok(await p.evaluate(()=>performance.getEntriesByType("resource").some(x=>x.name.includes("/assets/models/flower-rose.glb"))));
  assert.deepEqual(errors,[]);console.log("PASS fallback, no page errors");
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})