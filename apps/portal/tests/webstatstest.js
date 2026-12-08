// Website page (Morten, 8 Dec 2026: "show gains and potential areas of improvement"): our own visits left out, each
// figure compared with the period before, gains and suggestions. Example data only.
const {chromium}=require('playwright');const fs=require('fs');
const OWN='00000000-0000-0000-0000-00000000000a';
const day=n=>new Date(Date.now()-n*864e5).toISOString();
let id=0;const ev=[];
const visit=(v,d,city,country,ref,extra=[],secs=60)=>{ev.push({id:++id,at:day(d),visit:v,kind:'view',detail:'',path:'/',ref,utm:{},code:'',device:'phone',secs:0,country,city});
 extra.forEach(k=>ev.push({id:++id,at:day(d),visit:v,kind:k,detail:k==='section'?'contact':'',path:'/',ref:'',utm:{},code:'',device:'phone',secs:0,country,city}));
 ev.push({id:++id,at:day(d),visit:v,kind:'leave',detail:'',path:'/',ref:'',utm:{},code:'',device:'phone',secs,country,city});};
for(let i=0;i<40;i++) visit('own'+i,2,'Hua Hin','TH','');                       // our own testing: left out
for(let i=0;i<3;i++) visit('bot'+i,3,'Ashburn','US','',[],2);                    // data centre: left out
for(let i=0;i<32;i++) visit('cur'+i,4,'Copenhagen','DK','m.facebook.com',i<4?['section','email']:[],i<16?5:80);   // this period
for(let i=0;i<6;i++) visit('prev'+i,40,'Singapore','SG','',[],70);                // the period before
const T={profiles:[{id:OWN,role:'owner',active:true,contract_name:'Owner',data:{}}],config:[{key:'terms',value:{margin:0.09}}],site_events:ev,site_links:[]};
const page=(uid,T)=>'<!doctype html><html><head><meta charset=utf8></head><body>'+fs.readFileSync('index.html','utf8')
 .replace('<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js"></script>',`<script>window.__UID="${uid}";window.__T=${JSON.stringify(T)};window.__RPC={site_stats:()=>({visits:61,actions:{},byDay:[],sources:[],countries:[],cities:[],pages:[],devices:[],sections:[],finder:[],campaigns:[],avgSecs:0,links:[]})};</script><script src="tests/fake-supabase.js"></script>`)
 .replace('https://cdn.jsdelivr.net/npm/pdfmake@0.2.12/build/pdfmake.min.js','lib/node_modules/pdfmake/build/pdfmake.min.js')+'</body></html>';
const ok=(k,v)=>{console.log((v?'PASS ':'FAIL ')+k);};
(async()=>{const b=await chromium.launch();const errs=[];
 for(const w of [1400,390]){
  fs.writeFileSync('t_web.html',page(OWN,T));const p=await b.newPage({viewport:{width:w,height:900}});p.on('pageerror',e=>errs.push(e.message));
  await p.goto('http://localhost:8765/t_web.html');await p.waitForTimeout(2500);
  await p.evaluate(()=>{S.view='website';render();});await p.waitForTimeout(1500);
  let t=await p.textContent('#main');
  if(w===1400){
   ok('own towns and data centres are left out of the visits', /Visits\s*32/.test(t));
   ok('the visits are compared with the period before', t.includes('▲ 433% (before: 6)'));
   ok('gains list a new source', t.includes('Source m.facebook.com: 32 visits (new)'));
   ok('suggestions say how many visits are left out', t.includes('43 visits from our own towns and from data centres are left out'));
   ok('suggestions name the quick leavers', t.includes('50% of visitors leave within 10 seconds'));
   ok('suggestions explain social visits without long links', t.includes('days posts went out'));
   ok('every new field has a ?', await p.evaluate(()=>!!document.querySelector('#fh_web_hideown')&&!!document.querySelector('#fh_web_own')));
   await p.uncheck('#web_hideown');await p.waitForTimeout(400);t=await p.textContent('#main');
   ok('unticking shows every visit', /Visits\s*75/.test(t));
   await p.check('#web_hideown');await p.fill('#web_own','Hua Hin, Copenhagen');await p.click('[data-web="own"]');await p.waitForTimeout(600);
   const cfg=await p.evaluate(()=>(window.__T.config||[]).find(r=>r.key==='website'));
   ok('our own towns are saved in config/website', cfg&&JSON.stringify(cfg.value.own)==='["Hua Hin","Copenhagen"]');
   t=await p.textContent('#main');
   ok('a saved town is left out at once', /Visits\s*0/.test(t));
  } else {
   ok('no sideways scrolling at 390 px', await p.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1));
  }
  await p.close();
 }
 fs.unlinkSync('t_web.html');
 console.log('ERRORS',JSON.stringify(errs));await b.close();
})();
