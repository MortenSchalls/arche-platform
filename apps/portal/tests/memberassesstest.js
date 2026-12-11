// Member assessment (Morten, 8 Dec 2026: "add one for Natalia and for Sandro and myself to work with"): the Director opens
// an assessment card for a team member without a join request; an assessor sees it under Supervision and can tick and note;
// the member does not see it; the Director closes it. Example data only.
const {chromium}=require('playwright');const fs=require('fs');
const OWN='00000000-0000-0000-0000-00000000000a', MEM='00000000-0000-0000-0000-00000000000b', ASR='00000000-0000-0000-0000-00000000000c';
const T={profiles:[{id:OWN,role:'owner',active:true,contract_name:'Owner',data:{}},
 {id:MEM,role:'broker',active:true,contract_name:'Example Member',base:'Example Country',since:'2026-01-01T00:00:00Z',data:{roster:true,onboarding:{issuedAt:'2026-01-01T00:00:00Z'}}},
 {id:ASR,role:'broker',active:true,contract_name:'Example Assessor',since:'2026-01-01T00:00:00Z',data:{roster:true,onboarding:{issuedAt:'2026-01-01T00:00:00Z'},rights:{supervise:true,assess:true,train:true}}}],
 config:[{key:'terms',value:{margin:0.09}}],
 training_runs:[MEM,ASR].map(u=>({owner_id:u,id:'onboarding',data:{ackAt:'2026-01-02T00:00:00Z'}}))};
const page=(uid,T)=>'<!doctype html><html><head><meta charset=utf8></head><body>'+fs.readFileSync('index.html','utf8')
 .replace('<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js"></script>',`<script>window.__UID="${uid}";window.__T=${JSON.stringify(T)};</script><script src="tests/fake-supabase.js"></script>`)
 .replace('https://cdn.jsdelivr.net/npm/pdfmake@0.2.12/build/pdfmake.min.js','lib/node_modules/pdfmake/build/pdfmake.min.js')+'</body></html>';
let fails=0;const ok=(k,v)=>{console.log((v?'PASS ':'FAIL ')+k);if(!v)fails++;};
(async()=>{const b=await chromium.launch();const errs=[];
 for(const w of [1400,390]){
  // the Director opens the card
  fs.writeFileSync('t_ma.html',page(OWN,T));let p=await b.newPage({viewport:{width:w,height:900}});p.on('pageerror',e=>errs.push(e.message));
  await p.goto('http://localhost:8765/t_ma.html');await p.waitForTimeout(2500);
  await p.evaluate(()=>{S.view='onboarding';render();});await p.waitForTimeout(800);
  ok(w+' Onboarding has Member assessments',await p.locator('#maPanel').count()===1);
  await p.selectOption('#ma_pick',MEM);await p.locator('[data-ma="open"]').click();await p.waitForTimeout(1200);
  ok(w+' card opened for the member',await p.locator(`#ma_${MEM}`).count()===1&&/Example Member/.test(await p.locator(`#ma_${MEM}`).textContent()));
  const T2=await p.evaluate(()=>window.__T);
  const row=(T2.assessments||[]).find(r=>r.id===MEM);
  ok(w+' stored on the private assessment record',!!(row&&row.data&&row.data.member&&row.data.member.openedAt));
  ok(w+' card shows skills and interview',await p.locator(`[data-qs="quote"][data-uid="${MEM}"]`).count()===1&&await p.locator(`[data-qi="why"][data-uid="${MEM}"]`).count()===1);
  ok(w+' no agreement step on an open member card',!/Passed: send agreement/i.test(await p.locator(`#ma_${MEM}`).textContent()));
  ok(w+' audit names the member',/Member assessment opened/.test(JSON.stringify(T2.audit||T2.audit_log||[])));
  let sw=await p.evaluate(()=>document.documentElement.scrollWidth);ok(w+' Director view: no sideways scrolling',sw<=w+1);
  await p.close();
  // the assessor sees and works on it
  const T3=JSON.parse(JSON.stringify(T2));
  fs.writeFileSync('t_ma.html',page(ASR,T3));p=await b.newPage({viewport:{width:w,height:900}});p.on('pageerror',e=>errs.push(e.message));
  await p.goto('http://localhost:8765/t_ma.html');await p.waitForTimeout(2500);
  await p.evaluate(()=>{S.view='supervise';render();});await p.waitForTimeout(1200);
  ok(w+' assessor sees the card under Supervision',await p.locator(`#ma_${MEM}`).count()===1);
  ok(w+' assessor has no open/close buttons',await p.locator('[data-ma]').count()===0);
  await p.locator(`[data-qs="quote"][data-uid="${MEM}"]`).check();await p.waitForTimeout(900);
  const T4=await p.evaluate(()=>window.__T);const r4=(T4.assessments||[]).find(r=>r.id===MEM);
  ok(w+' assessor tick saved and member marker kept',!!(r4&&r4.data.skills&&r4.data.skills.quote&&r4.data.member&&r4.data.member.openedAt));
  sw=await p.evaluate(()=>document.documentElement.scrollWidth);ok(w+' assessor view: no sideways scrolling',sw<=w+1);
  await p.close();
  // the member does not see it
  fs.writeFileSync('t_ma.html',page(MEM,JSON.parse(JSON.stringify(T4))));p=await b.newPage({viewport:{width:w,height:900}});p.on('pageerror',e=>errs.push(e.message));
  await p.goto('http://localhost:8765/t_ma.html');await p.waitForTimeout(2500);
  ok(w+' member sees no card',await p.locator('#maPanel').count()===0&&await p.evaluate(()=>!(window.maOpen&&window.maOpen().length)));
  await p.close();
  // the Director closes it
  fs.writeFileSync('t_ma.html',page(OWN,JSON.parse(JSON.stringify(T4))));p=await b.newPage({viewport:{width:w,height:900}});p.on('pageerror',e=>errs.push(e.message));
  await p.goto('http://localhost:8765/t_ma.html');await p.waitForTimeout(2500);
  await p.evaluate(()=>{S.view='onboarding';render();});await p.waitForTimeout(1200);
  await p.locator(`[data-ma="close"][data-uid="${MEM}"]`).click();await p.waitForTimeout(1000);
  ok(w+' closed card leaves the open list, record kept',await p.evaluate(M=>!maOpen().some(([id])=>id===M)&&!!(S.assess[M]&&S.assess[M].member.closedAt&&S.assess[M].skills.quote),MEM));
  // without an agreement it waits under "Closed, waiting for the agreement" (Morten, 11 Dec 2026)
  ok(w+' a member without an agreement waits for it, with the reason it cannot go yet',/Closed, waiting for the agreement/.test(await p.locator('#maPanel').textContent())&&await p.locator(`[data-ma="send"][data-uid="${MEM}"]`).isDisabled()&&/not complete/.test(await p.locator(`#ma_${MEM}`).textContent()));
  // the assessment completed: the agreement goes to the member's portal
  await p.evaluate(async M=>{const a=S.assess[M];const full={...a,min:Object.fromEntries(Object.keys(QUAL_MIN).map(k=>[k,true])),skills:Object.fromEntries(Object.keys(ASK_SKILLS).map(k=>[k,true])),interview:Object.fromEntries(Object.keys(ASK_INTERVIEW).map(k=>[k,'Example note']))};await S.db.doc('assess/'+M).set(full);S.assess[M]=full;S.roster[M]={...S.roster[M],base:S.roster[M].base||'Example Country'};S.intakeCfgOverride=true;render();},MEM);await p.waitForTimeout(800);
  await p.evaluate(()=>{window.countryChecked=()=>true;S.company={name:'Example Co',reg:'X',address:'Example address',email:'bookings@example.com',signName:'Example Director',signTitle:'Director',...(S.company||{})};render();});await p.waitForTimeout(400);
  await p.fill(`#ma_note_${MEM}`,'Example assessment passed');await p.locator(`[data-ma="send"][data-uid="${MEM}"]`).click();await p.waitForTimeout(1200);
  const T5=await p.evaluate(()=>window.__T);const ag=(T5.agreements||[]).find(r=>r.id===MEM);
  ok(w+' Passed: send agreement puts it on the member\'s record as sent',!!(ag&&ag.data.status==='sent'&&ag.data.member===true&&ag.data.assess.notes));
  await p.close();
  // the member sees it on Today and opens it to sign
  fs.writeFileSync('t_ma.html',page(MEM,JSON.parse(JSON.stringify(T5))));p=await b.newPage({viewport:{width:w,height:900}});p.on('pageerror',e=>errs.push(e.message));
  await p.goto('http://localhost:8765/t_ma.html');await p.waitForTimeout(2500);
  await p.evaluate(()=>{S.view=navItems().some(x=>x[0]==='today')?'today':'home';render();});await p.waitForTimeout(1200);
  ok(w+' the member sees Read and sign your agreement',await p.locator('#agrBanner').count()===1);
  await p.locator('#agrBanner [data-agr="open"]').click();await p.waitForTimeout(800);
  ok(w+' Read and sign opens the agreement form',await p.locator('#agrForm').count()===1);
  sw=await p.evaluate(()=>document.documentElement.scrollWidth);ok(w+' member view: no sideways scrolling',sw<=w+1);
  await p.close();
  // signed: the Director countersigns and the card leaves
  const T6=JSON.parse(JSON.stringify(T5));const g6=T6.agreements.find(r=>r.id===MEM);g6.data={...g6.data,status:'signed',signedName:'Example Member',signedAt:'2026-12-11T05:00:00Z',details:{consultant:'Example Member'}};
  fs.writeFileSync('t_ma.html',page(OWN,T6));p=await b.newPage({viewport:{width:w,height:900}});p.on('pageerror',e=>errs.push(e.message));
  await p.goto('http://localhost:8765/t_ma.html');await p.waitForTimeout(2500);
  await p.evaluate(()=>{S.company={...(S.company||{}),signName:'Example Director',signTitle:'Director'};S.view='onboarding';render();});await p.waitForTimeout(1200);
  await p.fill(`#ma_mail_${MEM}`,'example.member@archeaviation.com');  await p.locator(`[data-ma="counter"][data-uid="${MEM}"]`).click();await p.waitForTimeout(1200);
  const T7=await p.evaluate(()=>window.__T);const g7=(T7.agreements||[]).find(r=>r.id===MEM);
  ok(w+' Countersign puts the agreement in force and the card leaves',!!(g7&&g7.data.status==='active'&&g7.data.counterAt)&&await p.locator(`#ma_${MEM}`).count()===0);
  const pr7=(T7.profiles||[]).find(r=>r.id===MEM)||{};const ro7=await p.evaluate(M=>S.roster[M],MEM);
  ok(w+' the member gets the Archē email and the onboarding package',ro7&&ro7.workEmail==='example.member@archeaviation.com'&&ro7.onboarding&&ro7.onboarding.issuedAt&&ro7.onboarding.agreement);
  await p.close();}
 ok('no script errors',!errs.length);if(errs.length)console.log(errs.slice(0,3));
 fs.unlinkSync('t_ma.html');await b.close();console.log(fails?fails+' FAILED':'member assessment: all passed');})();
