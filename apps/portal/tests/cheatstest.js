// Call cheat sheets (Morten, 8 Dec 2026): Training > Call cheat sheets shows every card from cheats.json (the manual's
// Appendix B.7 master), the "Which card?" index opens the right card, print buttons are there, no sideways scroll. Example data only.
const {chromium}=require('playwright');const fs=require('fs');
const BRK='00000000-0000-0000-0000-00000000000b';
const T={profiles:[{id:BRK,role:'broker',active:true,contract_name:'Example Broker',since:'2026-01-01T00:00:00Z',data:{roster:true,onboarding:{issuedAt:'2026-01-01T00:00:00Z'}}}],config:[{key:'terms',value:{margin:0.09}}],training_runs:[{owner_id:BRK,id:'onboarding',data:{ackAt:'2026-01-02T00:00:00Z'}}]};
const page=(uid,T)=>'<!doctype html><html><head><meta charset=utf8></head><body>'+fs.readFileSync('index.html','utf8')
 .replace('<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js"></script>',`<script>window.__UID="${uid}";window.__T=${JSON.stringify(T)};</script><script src="tests/fake-supabase.js"></script>`)
 .replace('https://cdn.jsdelivr.net/npm/pdfmake@0.2.12/build/pdfmake.min.js','lib/node_modules/pdfmake/build/pdfmake.min.js')+'</body></html>';
const J=JSON.parse(fs.readFileSync('cheats.json','utf8'));
let fails=0;const ok=(k,v)=>{console.log((v?'PASS ':'FAIL ')+k);if(!v)fails++;};
(async()=>{const b=await chromium.launch();const errs=[];
 for(const w of [1400,390]){
  fs.writeFileSync('t_cs.html',page(BRK,T));const p=await b.newPage({viewport:{width:w,height:900}});p.on('pageerror',e=>errs.push(e.message));
  await p.goto('http://localhost:8765/t_cs.html');await p.waitForTimeout(2500);
  await p.evaluate(()=>{S.view='training';S.trTab='course';render();});await p.waitForTimeout(500);
  ok(w+' Training has a Call cheat sheets tab',await p.locator('[data-trtab="calls"]').count()===1);
  await p.locator('[data-trtab="calls"]').click();await p.waitForTimeout(1500);
  ok(w+' every card shown ('+J.cards.length+')',await p.locator('.callcard').count()===J.cards.length);
  ok(w+' Which card? lists every situation',await p.locator('[data-cheat="open"]').count()===J.index.length);
  await p.locator('[data-cheat="open"][data-id="cancel"]').click();await p.waitForTimeout(600);
  ok(w+' index opens the right card',await p.evaluate(()=>!!document.getElementById('cc_cancel').open));
  const txt=await p.locator('#cc_cancel').textContent();
  ok(w+' card runs Open, Ask, Close, Avoid, After the call',/1 · Open[\s\S]*2 · Ask[\s\S]*3 · Close[\s\S]*Avoid[\s\S]*After the call/.test(txt));
  ok(w+' print buttons',await p.locator('[data-cheat="printall"]').count()===1&&await p.locator('[data-cheat="print1"]').count()===J.cards.length);
  const sw=await p.evaluate(()=>document.documentElement.scrollWidth);ok(w+' no sideways scrolling',sw<=w+1);
  await p.screenshot({path:`/tmp/cheats_${w}.png`,fullPage:false});
  await p.close();}
 ok('no script errors',!errs.length);if(errs.length)console.log(errs.slice(0,3));
 fs.unlinkSync('t_cs.html');await b.close();console.log(fails?fails+' FAILED':'cheat sheets: all passed');})();
