// Phone navigation (Morten, 7 Dec 2026): viewport setting present, the open menu covers the page in two columns, taps navigate and close it. Example data only.
const {chromium}=require('playwright');const fs=require('fs');
const OWN='00000000-0000-0000-0000-00000000000a',B1='00000000-0000-0000-0000-0000000000b1',B2='00000000-0000-0000-0000-0000000000b2',B3='00000000-0000-0000-0000-0000000000b3';
const ago=d=>new Date(Date.now()-d*864e5).toISOString(), day=d=>ago(d).slice(0,10);
const trip=(o,id,enq,stage,extra={})=>({owner_id:o,id,data:{client:{name:'Example Client'},enquiryAt:ago(enq),created:ago(enq),quote:{opPrice:40000,direct:1000},trip:{legs:[{from:'VTBS',to:'WSSS',date:day(enq-3)}]},...extra.d}});
const st=(o,id,state,issued,extra={})=>({owner_id:o,id,data:{state,issuedAt:ago(issued),confIssued:{at:ago(issued)},signed:{at:ago(issued-1)},price:45000,opPrice:40000,direct:1000,history:[],...extra}});
const trips=[],sts=[];
// B1: strong, keeps the rules
for(let i=0;i<6;i++){trips.push(trip(B1,'a'+i,40-i*5,'',{d:{followUp:{at:ago(30-i*5),ch:'Call'},ratingReq:{at:ago(30-i*5)},rating:{overall:5,broker:5}}}));sts.push(st(B1,'a'+i,'flown',38-i*5,{flownDate:day(31-i*5),clientPaid:{at:ago(35)},operatorPaid:{at:ago(35)}}));}
// B2: books, breaks rules (no follow-up, returned files)
for(let i=0;i<5;i++){trips.push(trip(B2,'b'+i,50-i*6));sts.push(st(B2,'b'+i,'flown',40-i*6,{flownDate:day(35-i*6),history:[{t:ago(45),by:'ops',a:'Returned to broker'}]}));}
// B3: new, little data
trips.push(trip(B3,'c0',3));
const T={profiles:[{id:OWN,role:'owner',active:true,contract_name:'Owner',data:{}},...[[B1,'Example Anna'],[B2,'Example Ben'],[B3,'Example Cleo']].map(([id,n])=>({id,role:'broker',active:true,contract_name:n,data:{roster:true,onboarding:{issuedAt:ago(60)}}}))],
 config:[{key:'terms',value:{margin:0.09,threshold:8}},{key:'company',value:{name:'Example Co'}}],intel:[],trips,trip_status:sts,leads:[],prospects:[],optouts:[],join_requests:[],agreements:[],enquiry_pool:[]};
const page=(T)=>'<!doctype html><html><head><meta charset=utf8></head><body>'+fs.readFileSync('index.html','utf8').replace('<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js"></script>',`<script>window.__UID="${OWN}";window.__T=${JSON.stringify(T)};</script><script src="tests/fake-supabase.js"></script>`).replace('https://cdn.jsdelivr.net/npm/pdfmake@0.2.12/build/pdfmake.min.js','lib/node_modules/pdfmake/build/pdfmake.min.js')+'</body></html>';
const ok=(k,v)=>console.log((v?'PASS ':'FAIL ')+k);
(async()=>{const {devices}=require('playwright');const b=await chromium.launch();const errs=[];
 ok('viewport setting in the portal and the academy', /name="viewport" content="width=device-width/.test(fs.readFileSync('index.html','utf8')) && /name="viewport" content="width=device-width/.test(fs.readFileSync('academy.html','utf8')));
 fs.writeFileSync('t_pm.html',page(T));
 for (const dev of ['iPhone 13','iPhone SE']){const ctx=await b.newContext({...devices[dev]});const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));
  await p.goto('http://localhost:8765/t_pm.html');await p.waitForTimeout(3000);await p.evaluate(()=>{S.view='today';render();});await p.waitForTimeout(900);
  const w=await p.evaluate(()=>[innerWidth,document.documentElement.scrollWidth]);ok(dev+': page as wide as the phone, no sideways scroll',w[0]<=400&&w[1]<=w[0]);
  await p.tap('#menuBtn');await p.waitForTimeout(500);
  const o=await p.evaluate(()=>{const n=document.getElementById('nav');const c=getComputedStyle(n).gridTemplateColumns.split(' ').length;return {fixed:getComputedStyle(document.querySelector('.bar')).position,cols:c,tab:getComputedStyle(document.getElementById('tabbar')).display,label:document.getElementById('menuBtn').textContent,h:document.querySelector('.bar').scrollHeight,ih:innerHeight}});
  ok(dev+': open menu covers the page in two columns, tab bar hidden, Close shown',o.fixed==='fixed'&&o.cols===2&&o.tab==='none'&&/Close/.test(o.label));
  ok(dev+': open menu at most about 1.5 screens tall ('+o.h+' of '+o.ih+')',o.h<=o.ih*1.5);
  await p.tap('#nav [data-view="team"]');await p.waitForTimeout(700);
  const a=await p.evaluate(()=>[S.view,!!S.menuOpen,getComputedStyle(document.getElementById('tabbar')).display,document.getElementById('menuBtn').textContent]);
  ok(dev+': tapping an item opens it and closes the menu',a[0]==='team'&&!a[1]&&a[2]!=='none'&&a[3]==='Menu');
  await ctx.close();}
 // a broker gets one column without the Director's headings; a phone turned sideways and a tablet get the same menu
  for (const [dev,uid] of [['iPhone SE',B1],['iPhone 13 landscape',OWN],['iPad Mini',OWN]]){
  fs.writeFileSync('t_pm.html',page(T).replace('window.__UID="'+OWN+'"','window.__UID="'+uid+'"'));
  const ctx=await b.newContext({...devices[dev]});const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));
  await p.goto('http://localhost:8765/t_pm.html');await p.waitForTimeout(3000);await p.evaluate(()=>{S.view='today';render();});await p.waitForTimeout(900);
  const bar=await p.evaluate(()=>[document.querySelector('.bar').getBoundingClientRect().height,innerHeight,getComputedStyle(document.getElementById('menuBtn')).display]);
  ok(dev+(uid===B1?' (broker)':'')+': header stays small with a Menu button ('+Math.round(bar[0])+' px)',bar[0]<bar[1]*0.3&&bar[2]!=='none');
  await p.tap('#menuBtn');await p.waitForTimeout(500);
  const o=await p.evaluate(()=>[getComputedStyle(document.querySelector('.bar')).position,document.querySelectorAll('#nav [data-view]').length]);
  ok(dev+': open menu covers the page and lists the sections',o[0]==='fixed'&&o[1]>=5);
  await p.tap('#nav [data-view="trips"]');await p.waitForTimeout(700);
  const a=await p.evaluate(()=>[S.view,!!S.menuOpen]);ok(dev+': tapping a section opens it and closes the menu',a[0]==='trips'&&!a[1]);
  await ctx.close();}
 ok('no page errors',!errs.length);if(errs.length)console.log(errs);
 await b.close();fs.unlinkSync('t_pm.html');})();
