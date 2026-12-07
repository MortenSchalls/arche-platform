// Weekly briefing and empty-leg alerts in the portal (Morten, 7 Dec 2026): the Director's draft screen, a broker reading an
// issue and pressing "I have read this", the request-first empty-leg list (take, searched today, found a leg, who fits),
// the menus, and no sideways scrolling on a phone. The servers are stood in for here; their own tests are
// briefing.test.mjs. Example data only.
const {chromium}=require('playwright');const fs=require('fs');
const OWN='00000000-0000-0000-0000-00000000000a', BRK='00000000-0000-0000-0000-00000000000b';
const T={profiles:[{id:OWN,role:'owner',active:true,contract_name:'Owner',data:{}},{id:BRK,role:'broker',active:true,contract_name:'Example Broker',data:{roster:'true',role:'broker',active:true}}],
 config:[{key:'terms',value:{margin:0.09,unit:45000,threshold:8,rate1:0.27,rate2:0.35}}],intel:[],trips:[{owner_id:BRK,id:'k1',data:{stage:'enquiry',updated:new Date().toISOString(),client:{name:'Example Kept',email:'kept@example.com',phone:'+65 6000 0001',keep:{at:'2026-12-07T08:00:00Z',how:'website quote form'}},trip:{legs:[{from:'WSSL',to:'VTBS',date:'2027-01-10'}]}}},{owner_id:BRK,id:'k2',data:{stage:'enquiry',updated:new Date().toISOString(),client:{name:'Example Not Kept',email:'no@example.com'},trip:{legs:[{from:'WSSL',to:'VTBS',date:'2027-01-11'}]}}}],trip_status:[],
 step_requests:[],leads:[],prospects:[],optouts:[],join_requests:[],agreements:[],training_runs:[]};
const page=(uid,T)=>'<!doctype html><html><head><meta charset=utf8></head><body>'+fs.readFileSync('index.html','utf8').replace('<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js"></script>',`<script>window.__UID="${uid}";window.__T=${JSON.stringify(T)};</script><script src="tests/fake-supabase.js"></script>`).replace('https://cdn.jsdelivr.net/npm/pdfmake@0.2.12/build/pdfmake.min.js','lib/node_modules/pdfmake/build/pdfmake.min.js')+'</body></html>';
const ok=(k,v,x)=>{console.log((v?'PASS ':'FAIL ')+k+(v||x===undefined?'':' '+JSON.stringify(x)));if(!v)process.exitCode=1;};
const Q=[{id:'q1',kind:'sales',text:'Example sales words.',who:'Example Author',source:'Example Book (1999)'},{id:'q2',kind:'inspirational',text:'Example inspiring words.',who:'Example Person',source:'Example Letter (1900)'},{id:'q3',kind:'aviation',text:'Example flying words.',who:'Example Pilot',source:'Example Memoir (1939)'}];
const DRAFT={id:'BR-2026-W50',data:{status:'draft',number:1,title:'Archē Briefing No. 1',quotes:Q,quote:null,hello:'Hello everyone,\n\nHere is what is new.',items:[{date:'2026-12-07',text:'Example change one.',on:true},{date:'2026-12-06',text:'Example change two.',on:true}],habits:'',soon:'',signoff:'Morten, Director'}};
const ISSUE={id:'BR-2026-W49',title:'Archē Briefing No. 1',number:1,sentAt:'2026-12-07T08:00:00Z',quote:Q[1],hello:'Hello everyone,',items:[{date:'2026-12-07',text:'Example change one.'}],habits:'',soon:'',signoff:'Morten, Director',readAt:null};
const SIGN=[{id:'s1',route:'Singapore - Bangkok',at:'2026-12-01T00:00:00Z'},{id:'s2',route:'Hong Kong',at:'2026-12-02T00:00:00Z',by:'00000000-0000-0000-0000-0000000000cc',byName:'Other Broker'}];
(async()=>{const b=await chromium.launch();const errs=[];const calls=[];
 const stub=async(p)=>{await p.route('**/api/briefing',async r=>{const body=JSON.parse(r.request().postData()||'{}');calls.push(body);
     const j=body.act==='dir.list'?{issues:[DRAFT],reads:[],people:[{id:BRK,name:'Example Broker',kind:'member',on:true},{id:'00000000-0000-0000-0000-0000000000dd',name:'Example Joiner',kind:'joining',progress:'12 of 19 academy steps',on:true}]}
       :body.act==='dir.save'?{ok:true,data:{...DRAFT.data,quote:body.patch&&body.patch.pick?Q.find(q=>q.id===body.patch.pick)||null:null}}
       :body.act==='mine'?{issues:[ISSUE]}:{ok:true};
     r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(j)});});
   await p.route('**/api/legs',async r=>{const body=JSON.parse(r.request().postData()||'{}');calls.push(body);
     const j=body.act==='list'?{signups:SIGN.map(s=>body._taken&&s.id==='s1'?{...s,by:BRK}:s)}:body.act==='match'?{matches:[{id:'s1',route:'Singapore - Bangkok',at:'2026-12-01T00:00:00Z',fit:'both'}]}:{ok:true};
     if(body.act==='take'){SIGN[0].by=BRK;SIGN[0].byName='Example Broker';}
     r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(j)});});};
 // the Director: the draft with three quotes, the people to send to, Send waits for a press
 let f='t_br1.html';fs.writeFileSync(f,page(OWN,T));let p=await b.newPage();p.on('pageerror',e=>errs.push(e.message));await stub(p);
 await p.goto('http://localhost:8765/'+f);await p.waitForTimeout(3500);
 let nav=await p.evaluate(()=>navItems().map(x=>x[0]));
 ok('the Director has Briefing and Empty-leg alerts in the menu',nav.includes('briefing')&&nav.includes('legs'),nav);
 await p.evaluate(()=>{S.view='briefing';render();});await p.waitForTimeout(800);
 let h=await p.$eval('#main',e=>e.innerText);
 ok('the draft shows three quotes to pick from, one of each kind',/Sales/.test(h)&&/Inspirational/.test(h)&&/Aviation and service/.test(h)&&(await p.$$('input[name=br_q]')).length===3);
 ok('the changes from the change log are listed with ticks',/Example change one/.test(h)&&(await p.$$('[data-bri]')).length===2);
 ok('brokers and people close to joining are listed to tick',/Example Broker/.test(h)&&/Example Joiner/.test(h)&&/12 of 19 academy steps/.test(h));
 ok('nothing has been sent by opening the screen',!calls.some(c=>c.act==='dir.send'));
 await p.click('input[name=br_q][value=q2]');await p.waitForTimeout(500);
 ok('picking a quote saves it on the draft',calls.some(c=>c.act==='dir.save'&&c.patch&&c.patch.pick==='q2'));
 p.once('dialog',d=>d.dismiss());await p.click('[data-brf^="send|"]');await p.waitForTimeout(500);
 ok('Send asks first, and nothing goes out when the Director says no',!calls.some(c=>c.act==='dir.send'));
 await p.setViewportSize({width:390,height:844});await p.waitForTimeout(300);
 ok('the draft screen fits a phone (no sideways scroll)',await p.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1));
 await p.close();
 // a broker: the issue opens with the quote, and "I have read this"
 f='t_br2.html';fs.writeFileSync(f,page(BRK,T));p=await b.newPage();p.on('pageerror',e=>errs.push(e.message));await stub(p);
 await p.goto('http://localhost:8765/'+f);await p.waitForTimeout(3500);
 nav=await p.evaluate(()=>navItems());
 ok('a broker sees Briefing with the number not read yet',nav.some(x=>x[0]==='briefing'&&/1 new/.test(x[1])),nav);
 await p.evaluate(()=>{S.view='briefing';render();});await p.waitForTimeout(600);
 h=await p.$eval('#main',e=>e.innerText);
 ok('the issue opens with the quote and its source, before the news',h.indexOf('Example inspiring words.')>=0&&h.indexOf('Example inspiring words.')<h.indexOf('Example change one.')&&/Example Letter \(1900\)/.test(h));
 await p.click('[data-brf^="read|"]');await p.waitForTimeout(500);
 ok('"I have read this" is sent to the read log',calls.some(c=>c.act==='read'&&c.id==='BR-2026-W49'));
 // empty legs: request first
 await p.evaluate(()=>{S.view='legs';render();});await p.waitForTimeout(800);
 h=await p.$eval('#main',e=>e.textContent);
 ok('the requests show the routes, never an email address, and who has each',/Wants: Singapore - Bangkok/.test(h)&&/with Other Broker/.test(h)&&!/@/.test(h));
 await p.click('[data-lg="take|s1"]');await p.waitForTimeout(800);
 h=await p.$eval('#main',e=>e.innerText);
 ok('a taken request is the broker\'s, to search today',/Your requests \(1\)/.test(h)&&/search today/.test(h));
 nav=await p.evaluate(()=>navItems());
 ok('the menu shows how many requests still need today\'s search',nav.some(x=>x[0]==='legs'&&/1 to search/.test(x[1])),nav);
 await p.click('[data-lg="found|s1"]');await p.waitForTimeout(400);
 await p.fill('#lg_from','Singapore');await p.fill('#lg_to','Bangkok');await p.fill('#lg_date','2099-01-10');
 await p.click('[data-lg^="find|s1"]');await p.waitForTimeout(600);
 h=await p.$eval('#main',e=>e.innerText);
 const fx={req:/Your request/.test(h),from:await p.$eval('#lg_from',e=>e.value).catch(()=>null),tick:await p.$eval('[data-lgt="s1"]',e=>e.checked).catch(()=>null)};
 ok('Find who fits ticks the request and keeps what was typed',fx.req&&fx.from==='Singapore'&&fx.tick,fx);
 p.once('dialog',d=>d.dismiss());await p.click('[data-lg^="send|"]');await p.waitForTimeout(400);
 ok('Send asks first; no email goes out when the broker says no',!calls.some(c=>c.act==='send'));
 // My clients: only clients who agreed, with the date; Opted out asks first
 await p.evaluate(()=>{S.view='myclients';render();});await p.waitForTimeout(600);
 h=await p.$eval('#main',e=>e.innerText);
 ok('My clients lists only clients who agreed, with the date and how',/Example Kept/.test(h)&&/website quote form/.test(h)&&!/Example Not Kept/.test(h)&&(await p.evaluate(()=>navItems().some(x=>x[0]==='myclients'))));
 p.once('dialog',d=>d.dismiss());await p.click('[data-cl^="out|"]');await p.waitForTimeout(400);
 ok('Opted out asks first; nothing changes when the broker says no',await p.evaluate(()=>!!allTrips().find(t=>t.did==='k1').d.client.keep));
 await p.evaluate(()=>{openEditor(allTrips().find(t=>t.did==='k1'));});await p.waitForTimeout(400);
 ok('the trip editor shows the consent tick with its date',await p.evaluate(()=>!!document.getElementById('e_keep')&&document.getElementById('e_keep').checked));
 await p.evaluate(()=>{S.editing=false;S.view='legs';render();});await p.waitForTimeout(300);
 await p.setViewportSize({width:390,height:844});await p.waitForTimeout(300);
 ok('the alert list fits a phone (no sideways scroll)',await p.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1));
 await b.close();
 ['t_br1.html','t_br2.html'].forEach(x=>{try{fs.unlinkSync(x);}catch(e){}});
 console.log('ERRORS',JSON.stringify(errs));if(errs.length)process.exitCode=1;
})();
