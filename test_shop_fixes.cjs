const {chromium}=require("playwright"),fs=require("fs"),path=require("path"),assert=require("node:assert/strict");
(async()=>{const browser=await chromium.launch({channel:"chrome",args:["--enable-unsafe-swiftshader"]});
try {
  const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:"reduce"});
  const root=__dirname,errors=[];
  p.on("pageerror",e=>errors.push(e.message));
  let fallback=false, corrupt=false;
  await p.route("**/*",r=>{
    const url=new URL(r.request().url()), name=decodeURIComponent(url.pathname.slice(1))||"index.html";
    const file=path.resolve(root,name);
    if(url.origin!=="http://localhost:8771"||!file.startsWith(root+path.sep)||!fs.existsSync(file)||(fallback&&name.endsWith("meshopt_decoder.js")))return r.abort();
    if(corrupt && name.endsWith("meshopt_decoder.js")) return r.fulfill({
      body:fs.readFileSync(file,"utf8")+'\n;MeshoptDecoder.decodeGltfBuffer=()=>{window.decodeFailed=true;throw Error("test decoder failure")};',
      contentType:"text/javascript"
    });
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
  const total=()=>p.evaluate(()=>{
    const t=getEffectiveOrderTotals(calculatePrice(),getMainFlowerCount());
    return t.combinedSub+t.combinedShip;
  });
  await p.evaluate(()=>{
    bouquetState.deliveryMode="postal";syncDeliveryModeUI();updateBouquet();
    addActiveBouquetToCart();
  });
  await p.reload();await ready();
  assert.equal(await total(),98,"reload must not add the draft twice");
  await p.evaluate(()=>{
    const field=document.querySelector("#pickup-location-input");
    field.value="QA point B";field.dispatchEvent(new Event("input"));
    const date=document.querySelector("#pickup-date-input");
    date.value=date.max;date.dispatchEvent(new Event("change"));
  });
  assert.equal(await total(),98);
  assert.ok(await p.evaluate(()=>buildCartOrderText().includes("QA point B") &&
    buildCartOrderText().includes(bouquetState.pickupDate) && buildCompleteOrderSummaryText()===buildCartOrderText()));
  await p.evaluate(()=>{
    const field=document.querySelector("#pickup-location-input");
    field.value="B".repeat(140);field.dispatchEvent(new Event("input"));
    const date=document.querySelector("#pickup-date-input");
    date.value="";date.dispatchEvent(new Event("change"));
  });
  await p.reload();await ready();
  assert.equal(await total(),98);
  assert.equal(await p.evaluate(()=>bouquetState.pickupLoc.length),140);
  assert.equal(await p.evaluate(()=>bouquetState.pickupDateISO),"");
  await p.evaluate(()=>addCartItem({id:"qa",name:"QA",unitPrice:39,quantity:1}));
  await tap("#top-price-pill");await tap('[data-cart-action="remove"]');await tap("#btn-cart-close");
  assert.equal(await total(),137,"removed bouquet is again a draft");
  await p.evaluate(()=>{
    clearCart();
    const stems=[];
    for(const [type,def] of Object.entries(flowerDefinitions)){
      if(type==="eucalyptus")continue;
      for(const variant of def.variants){
        if(stems.length<12)stems.push({type,variantId:variant.id,sizeId:def.defaultSize});
      }
    }
    for(let i=0;i<4;i++)stems.push({type:"eucalyptus"});
    Object.assign(bouquetState,{stems,includeLed:true,includeCard:true,message:"Q".repeat(60),pickupLoc:"B".repeat(100)});
    for(const key of Object.keys(bouquetState.counts))bouquetState.counts[key]=stems.filter(s=>s.type===key).length;
    addActiveBouquetToCart();
  });
  assert.ok(await p.evaluate(()=>{
    const details=loadCart()[0].details;
    return bouquetState.stems.length===16 && details.length>600 && details.includes("LED") &&
      [bouquetState.pickupLoc,bouquetState.pickupDate,bouquetState.message].every(v=>details.includes(v));
  }),"large bouquet details survive storage");
  await p.evaluate(()=>{clearCart();localStorage.removeItem(DRAFT_STORAGE_KEY)});
  await p.reload();await ready();
  const cardVisible=()=>p.evaluate(()=>Boolean(visualizer3D.cardGroup?.visible));
  await tap("[data-tab=card]");
  await tap("#addon-card-checkbox");
  assert.equal(await cardVisible(),true);
  const input=p.locator("#card-message-input");
  await input.fill("hi");await input.fill("");assert.equal(await price(),79);
  await input.fill("hi");
  await tap("#addon-card-checkbox");assert.equal(await cardVisible(),false);
  await p.evaluate(()=>updateBouquet());assert.equal(await cardVisible(),false);
  await tap("#addon-card-checkbox");
  await p.reload();await ready();await tap("[data-tab=card]");await input.fill("");assert.equal(await price(),79);
  await input.fill("test");await tap("#addon-led-checkbox");
  assert.equal(await price(),89);
  for(const n of [39,69,89,128]){
    await tap("[data-tab=presets]");
    await tap('[data-budget="'+n+'"]');
    assert.equal(await price(),n);
    assert.equal(await cardVisible(),false);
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
    const geometry=await p.evaluate(type=>{
      const i=bouquetState.stems.findIndex(s=>s.type===type),flower=visualizer3D.stemsGroup.children[i],stem=bouquetState.stems[i];
      const bounds=object=>{const box=new THREE.Box3().setFromObject(object);return {min:box.min.y,max:box.max.y}};
      let stemMesh,bloomRoot,meshes=0,visibleLeaves=0;
      flower.traverse(node=>{
        if(node.isMesh){meshes++;if(/stem$/i.test(node.name))stemMesh=node;}
        if(/bloom_root$/i.test(node.name))bloomRoot=node;
        if(node.isMesh&&/leaf/i.test(node.name)){let visible=true;for(let parent=node;parent;parent=parent.parent)if(!parent.visible)visible=false;if(visible)visibleLeaves++;}
      });
      visualizer3D.scene.updateMatrixWorld(true);
      if(type==="eucalyptus"){
        const relativeY=node=>{
          const local=stemMesh.worldToLocal(node.localToWorld(new THREE.Vector3()));
          return local.y;
        };
        const parts=flower.children[0].children.filter(n=>/Twig|Leaf/i.test(n.name));
        const initial=parts.map(relativeY);
        if(parts.length<18)throw Error("missing eucalyptus parts");
        for(const scale of [1.05,1.25,0.75,1]){
          stem.scale=scale;visualizer3D.setStemTransform(i,stem);
          visualizer3D.scene.updateMatrixWorld(true);
          parts.forEach((n,j)=>{if(Math.abs(relativeY(n)-initial[j])>1e-5)throw Error(n.name+" detached at "+scale)});
        }
      }
      const baseBefore=bounds(stemMesh).min,headBefore=bloomRoot?bloomRoot.position.y:null;
      stem.scale=1.25;visualizer3D.setStemTransform(i,stem);visualizer3D.scene.updateMatrixWorld(true);
      const baseAfter=bounds(stemMesh).min,headAfter=bloomRoot?bloomRoot.position.y:null;
      stem.scale=1;visualizer3D.setStemTransform(i,stem);visualizer3D.scene.updateMatrixWorld(true);
      return {meshes,visibleLeaves,baseDrift:baseAfter-baseBefore,headRise:headBefore===null?null:headAfter-headBefore};
    },type);
    console.log(type,geometry.meshes,"stem drift",geometry.baseDrift,"visible leaves",geometry.visibleLeaves);
    assert.ok(geometry.meshes>0);
    assert.ok(Math.abs(geometry.baseDrift)<0.0001,"stem extension keeps base in place");
    if(type!=="eucalyptus")assert.equal(geometry.visibleLeaves,0,"flower leaves are hidden");
    if(geometry.headRise!==null)assert.ok(Math.abs(geometry.headRise-0.6)<0.0001,"stem length moves bloom without stretching petals");
  }
  await p.evaluate(()=>{
    clearCart();
    bouquetState.includeLed=false;
    bouquetState.includeCard=false;
    bouquetState.message="";
    switchSidebarTab("flowers");
    applyPreset("velvetGerbera");
  });
  await ready();
  assert.equal(await price(),69);
  assert.ok(await p.evaluate(()=>{
    const flower=visualizer3D.stemsGroup.children[0];
    const ring=flower.getObjectByName("Amber_Ring");
    return ring.geometry.attributes.color && ring.material.color.r>ring.material.color.b &&
      !!flower.getObjectByName("Cream_Loops").geometry.attributes.uv;
  }));
  await tap('.size-pill[data-flower="velvetGerbera"][data-size="L"]');
  assert.equal(await price(),89);
  await tap('.btn-plus[data-flower="gerbera"]');
  assert.equal(await price(),158);
  await p.reload();await ready();
  assert.equal(await price(),158);
  assert.ok(await p.evaluate(()=>addActiveBouquetToCart() &&
    buildCartOrderText().includes("เยอบีร่ากำมะหยี่") &&
    decodeBouquetFromHash(encodeBouquetToHash()).stems.some(s=>s.type==="velvetGerbera" && s.sizeId==="L")));
  await p.locator("#product-velvet-gerbera select").selectOption("L");
  await tap("#product-velvet-gerbera .btn-add-product");
  assert.ok(await p.evaluate(()=>cartItems.some(i=>i.id==="catalog:velvetGerbera:L" && i.unitPrice===89)));
  await p.evaluate(()=>clearCart());
  const checks=await p.evaluate(()=>{
    const invalid={t:"rose",x:"Infinity",y:"-Infinity",d:"Infinity",sc:"Infinity",rt:"-Infinity",tl:"Infinity"};
    const stem=decodeBouquetFromHash("#b="+btoa(JSON.stringify({s:[invalid]}))).stems[0];
    const finite=[stem.x,stem.y,stem.z,stem.tilt,stem.rotation,stem.scale].every(Number.isFinite);
    bouquetState.counts=Object.fromEntries(Object.keys(flowerDefinitions).map(k=>[k,k==="rose"?2:0]));
    bouquetState.stems=[];
    rebuildStems();
    selectStem(0);selectFlowerSize("rose","S");
    selectStem(1);selectFlowerSize("rose","L");
    selectStem(0);
    const price=document.querySelector('[data-price-for="rose"]').textContent;
    document.querySelector('.btn-plus[data-flower="rose"]').click();
    const v=visualizer3D, canvas=v.renderer.domElement;
    const hidden=new THREE.Group(), child=new THREE.Object3D(), front=new THREE.Object3D();
    hidden.visible=false; hidden.add(child); child.userData.stemIndex=0; front.userData.stemIndex=1;
    const raycast=v.raycaster.intersectObjects;
    v.raycaster.intersectObjects=()=>[{object:child},{object:front}];
    canvas.dispatchEvent(new PointerEvent("pointerdown"));
    canvas.dispatchEvent(new PointerEvent("pointerup"));
    v.raycaster.intersectObjects=raycast;
    return {price,added:bouquetState.stems[2].sizeId,finite,scale:stem.scale,picked:selectedStemIndex};
  });
  console.log(checks);
  assert.deepEqual(checks,{price:"39.-",added:"S",finite:true,scale:1,picked:1});
  await p.locator('[data-tab="flowers"]').focus();
  await p.keyboard.press("ArrowRight");
  assert.equal(await p.evaluate(()=>document.activeElement.dataset.tab),"wrap");
  assert.ok(await p.evaluate(()=>document.querySelector("#card-message-input").labels.length &&
    [...document.querySelectorAll(".color-dot[data-flower]")].every(d=>d.hasAttribute("aria-label") && d.hasAttribute("aria-pressed"))));
  corrupt=true;await p.reload();await ready();
  assert.ok(await p.evaluate(()=>window.decodeFailed));
  const originals=await p.evaluate(()=>performance.getEntriesByType("resource").map(e=>new URL(e.name).pathname));
  for(const file of ["flower-rose.glb","bouquet-empty-wrap.glb"]){
    assert.ok(originals.includes("/assets/models/packed/"+file) && originals.includes("/assets/models/"+file),file);
  }
  corrupt=false;
  fallback=true;await p.reload();await ready();
  assert.ok(await p.evaluate(()=>performance.getEntriesByType("resource").some(x=>x.name.includes("/assets/models/flower-rose.glb"))));
  await p.route("**/bouquet3d.js*",r=>r.abort());
  await p.reload();
  assert.ok(await p.evaluate(()=>{
    const payload={s:[{t:"rose",x:"Infinity",y:"Infinity",d:"Infinity",tl:"Infinity"}]};
    applyDecodedBouquetState(decodeBouquetFromHash("#b="+btoa(JSON.stringify(payload))));
    renderBouquetStems();
    if(stemsGroup.childElementCount!==1 || /NaN|Infinity/.test(stemsGroup.innerHTML)) return false;
    applyPreset("velvetGerbera");
    return stemsGroup.querySelector("title")?.textContent==="เยอบีร่ากำมะหยี่" &&
      !!stemsGroup.querySelector('circle[fill="#da803b"]');
  }));
  assert.deepEqual(errors,[]);console.log("PASS fallback, no page errors");
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
