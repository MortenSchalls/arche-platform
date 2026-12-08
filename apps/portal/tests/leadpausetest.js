// Pause new leads for one broker (Morten, 8 Dec 2026: "stop her rotation for now"): the Director presses Pause in
// Today > Prospect rotation; the broker is marked Paused and the engine gives them no new or moved leads. Example data only.
const {chromium}=require('playwright');const fs=require('fs');
const OWN='00000000-0000-0000-0000-00000000000a', BRK='00000000-0000-0000-0000-00000000000b';
const T={profiles:[{id:OWN,role:'owner',active:true,contract_name:'Owner',data:{}},{id:BRK,role:'broker',active:true,contract_name:'Example Broker',since:'2026-01-01T00:00:00Z',data:{roster:true,onboarding:{issuedAt:'2026-01-01T00:00:00Z'}}}],config:[{key:'terms',value:{margin:0.09}}]};
const page=(uid,T)=>'<!doctype html><html><head><meta charset=utf8></head><body>'+fs.readFileSync('index.html','utf8')
 .replace('<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js"></script>',`<script>window.__UID="${uid}";window.__T=${JSON.stringify(T)};</script><script src="tests/fake-supabase.js"></script>`)
 .replace('https://cdn.jsdelivr.net/npm/pdfmake@0.2.12/build/pdfmake.min.js','lib/node_modules/pdfmake/build/pdfmake.min.js')+'</body></html>';
let fails=0;const ok=(k,v)=>{console.log((v?'PASS ':'FAIL ')+k);if(!v)fails++;};
(async()=>{const b=await chromium.launch();const errs=[];
 for(const w of [1400,390]){
  fs.writeFileSync('t_lp.html',page(OWN,T));const p=await b.newPage({viewport:{width:w,height:900}});p.on('pageerror',e=>errs.push(e.message));
  await p.goto('http://localhost:8765/t_lp.html');await p.waitForTimeout(2500);
  const show=()=>p.evaluate(B=>{S.assignRun={lastRun:new Date().toISOString(),by:'portal',report:{notes:[]},metrics:{[B]:{open:3,recv7:1,perf:50,breaches30:0,addsMonth:0,points:0}}};S.view='today';render();},BRK);
  await show();await p.waitForTimeout(800);
  const btn=p.locator(`[data-leadpause="${BRK}"]`);
  ok(w+' Pause button on the broker row',await btn.count()===1&&/Pause/.test(await btn.first().textContent()));
  await btn.first().click();await p.waitForTimeout(1200);await show();await p.waitForTimeout(600);
  const r=await p.evaluate(B=>(S.roster[B]||{}).leadsPaused,BRK);
  ok(w+' broker marked paused in the roster',r===true);
  ok(w+' row shows Paused and a Resume button',/Paused/.test(await p.textContent('#main'))&&/Resume/.test(await p.locator(`[data-leadpause="${BRK}"]`).first().textContent()));
  const audit=await p.evaluate(()=>JSON.stringify(window.__T.audit||window.__T.audit_log||[]));
  ok(w+' audit entry written',/New leads paused/.test(audit));
  await p.locator(`[data-leadpause="${BRK}"]`).first().click();await p.waitForTimeout(1200);
  ok(w+' Resume clears it',await p.evaluate(B=>!(S.roster[B]||{}).leadsPaused,BRK));
  const sw=await p.evaluate(()=>document.documentElement.scrollWidth);ok(w+' no sideways scrolling',sw<=w+1);
  await p.close();}
 ok('no script errors',!errs.length);if(errs.length)console.log(errs.slice(0,3));
 fs.unlinkSync('t_lp.html');await b.close();console.log(fails?fails+' FAILED':'lead pause: all passed');})();
