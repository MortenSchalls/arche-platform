// Partners in the portal (Morten, 7 Dec 2026): the partner discount on the price and the confirmation, commission on the
// full 9% fee, extras never discounted, the trip page note, the Introduction ID field, and Partners for the Director only.
// Example data only.
const {chromium}=require('playwright');const fs=require('fs');
const OWN='00000000-0000-0000-0000-00000000000a', BRK='00000000-0000-0000-0000-00000000000b';
const legs=[{from:'WSSL',to:'RJTT',date:'2027-01-15',time:'08:30',pax:6}];
const T={profiles:[{id:OWN,role:'owner',active:true,contract_name:'Owner',data:{}},{id:BRK,role:'broker',active:true,contract_name:'Example Broker',data:{roster:'true',role:'broker',active:true}}],
 config:[{key:'terms',value:{margin:0.09,unit:45000,threshold:8,rate1:0.27,rate2:0.35,ownerApproval:true}}],intel:[],
 trips:[{owner_id:BRK,id:'t1',data:{stage:'quoted',client:{name:'Example Client'},trip:{legs},quote:{opPrice:40000,direct:950},intro:{id:'PTR-0007-0012',disc:true,partner:'Example Travel',linkedAt:'2026-12-07T00:00:00Z'}}},
        {owner_id:BRK,id:'t2',data:{stage:'quoted',client:{name:'Example Client Two'},trip:{legs},quote:{opPrice:40000,direct:950},intro:{id:'PTR-0007-0013',disc:false,partner:'Example Travel',linkedAt:'2026-12-07T00:00:00Z'}}}],
 trip_status:[{owner_id:BRK,id:'t1',data:{state:'flown',ref:'AE-TEST-1',price:44190,introId:'PTR-0007-0012',introDisc:810,opPrice:40000,direct:950,clientPaid:true,operatorPaid:true,flownDate:'2027-01-15',clientPaidDate:'2027-01-08',operatorPaidDate:'2027-01-09'}}],
 step_requests:[],leads:[],prospects:[],optouts:[],join_requests:[],agreements:[],training_runs:[]};
const page=(uid,T)=>'<!doctype html><html><head><meta charset=utf8></head><body>'+fs.readFileSync('index.html','utf8').replace('<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js"></script>',`<script>window.__UID="${uid}";window.__T=${JSON.stringify(T)};</script><script src="tests/fake-supabase.js"></script>`).replace('https://cdn.jsdelivr.net/npm/pdfmake@0.2.12/build/pdfmake.min.js','lib/node_modules/pdfmake/build/pdfmake.min.js')+'</body></html>';
const ok=(k,v,x)=>{console.log((v?'PASS ':'FAIL ')+k+(v||x===undefined?'':' '+JSON.stringify(x)));if(!v)process.exitCode=1;};
(async()=>{const b=await chromium.launch();const errs=[];
 // the Director
 let f='t_pt1.html';fs.writeFileSync(f,page(OWN,T));let p=await b.newPage();p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:8765/'+f+'?steps=all');await p.waitForTimeout(4000);
 let r=await p.evaluate(()=>{const t1=allTrips().find(t=>t.did==='t1'),t2=allTrips().find(t=>t.did==='t2');
   const fresh={...t1,st:null};
   return {disc:tripPrice(fresh,40000,950),plain:tripPrice(t2,40000,950),extra:tripPrice(t1,1000,0,true),
     nav:navItems().some(x=>x[0]==='partners'),comm:commissionFor('00000000-0000-0000-0000-00000000000b'),
     conf:(()=>{const d=confData(t1,{},null);return {price:d.price,disc:d.introDisc};})(),
     confNew:(()=>{const d=confData(fresh,{},null);return {price:d.price,disc:d.introDisc};})(),
     block:introBlock(t1),block2:introBlock(t2),
     dirFee:tripPrice({...fresh,st:{marginEx:{pct:0.06}}},40000,950)};});
 ok('a fee set by the Director keeps the discount at 20% of the fee at 9% (43,564 at 6% less 810)',r.dirFee===43564-810,r.dirFee);
 ok('with the discount the price is 45,000 at 9% less 20% of the 4,050 fee: 44,190',r.disc===44190,r.disc);
 ok('without the discount the price is the normal 45,000',r.plain===45000,r.plain);
 ok('a cost added after the trip is never discounted (cost ÷ 0.91)',r.extra===1099,r.extra);
 const m=Object.values(r.comm)[0]||{};
 ok('commission is worked out on the full 9% fee (4,050), not the discounted one',Math.round(m.gp)===4050,m);
 ok('the confirmation carries the price after the discount and the discount line',r.conf.price==='44190'&&r.conf.disc&&r.conf.disc.amount===810&&r.conf.disc.id==='PTR-0007-0012',r.conf);
 ok('before issue the confirmation works the discount out itself',r.confNew.price==='44190'&&r.confNew.disc&&r.confNew.disc.amount===810,r.confNew);
 ok('the trip page shows the introduction and the rule',/Partner introduction PTR-0007-0012/.test(r.block)&&/full 9% fee/.test(r.block)&&/Never book this trip outside/.test(r.block)&&/normal price/.test(r.block2));
 ok('Partners is in the Director\'s menu',r.nav);
 const rp=await p.evaluate(()=>({tbl:reportTable('partners'),trips:reportTable('trips'),html:(S.view='reports',vReports())}));
 const hd=rp.tbl[0],row=rp.tbl.find(x=>x[1]==='PTR-0007-0012')||[];
 ok('the Partner fees report lists the introductions with the discount to the client',rp.tbl.length===3&&row[hd.indexOf('Partner discount to client USD')]===810&&row[hd.indexOf('Choice')]==='Discount to client'&&row[hd.indexOf('Partner status')]==='Discount given',rp.tbl);
 ok('the Trips report shows the partner columns',rp.trips[0].includes('Partner share USD')&&rp.trips[0].includes('Archē fee after partner USD'));
 ok('Reports show the Partner fees KPI and chart',/Partner fees this year/.test(rp.html)&&/Partner fees by month/.test(rp.html));
 // the confirmation itself shows the line
 const html=await p.evaluate(()=>{const t=allTrips().find(x=>x.did==='t1');const d=confData(t,confDraftFrom(t),null);const ev=CONF.evaluate(d);return {err:ev.ch.err,doc:CONF.html(d,true)};});
 ok('no "fee below 9%" error for a discounted price',!(html.err||[]).some(e=>/Archē fee is/.test(e)),html.err);
 ok('the confirmation shows the price before discount, "Partner ID: PTR-0007-0012 discount" and the price',/Charter price before discount<\/td><td class="num">USD 45,000/.test(html.doc)&&/Partner ID: PTR-0007-0012 discount<\/td><td class="num">−USD 810/.test(html.doc)&&/Charter price<\/td><td class="num">USD 44,190/.test(html.doc));
 await p.close();fs.unlinkSync(f);
 // the broker
 f='t_pt2.html';fs.writeFileSync(f,page(BRK,T));p=await b.newPage();p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:8765/'+f+'?steps=all');await p.waitForTimeout(4000);
 r=await p.evaluate(()=>({nav:navItems().some(x=>x[0]==='partners')}));
 ok('brokers have no Partners menu',!r.nav);
 await p.evaluate(()=>{openEditor(allTrips().find(t=>t.did==='t2'));});await p.waitForTimeout(300);
 r=await p.evaluate(()=>({field:!!document.getElementById('e_intro'),val:(document.getElementById('e_intro')||{}).value,ro:(document.getElementById('e_intro')||{}).readOnly,help:typeof FIELD_HELP==='object'&&!!FIELD_HELP.e_intro}));
 ok('the Client screen has the Introduction ID, fixed once linked, with its ? help',r.field&&r.val==='PTR-0007-0013'&&r.ro&&r.help,r);
 await p.evaluate(()=>{document.querySelector('[data-act="closeEd"]').click();});await p.waitForTimeout(500);await p.click('[data-act="new"]');await p.waitForTimeout(500);
 r=await p.evaluate(()=>{const e=document.getElementById('e_intro');return {field:!!e,ro:e&&e.readOnly};});
 ok('a new enquiry has the field, open to type',r.field&&!r.ro,r);
 // the steps to Active on the Director's Partners screen (11 Dec 2026), drawn with example data
 r=await p.evaluate(()=>{const keep=S.partnersData,ui=S.partnersUi;S.partnersData={partners:[{id:'PTR-0003',data:{company:'Example Retreats Ltd',status:'draft',owners:['Example Owner'],kybRef:'KYB-2026-AB12',kybAt:'2026-12-11',kyb:{outcome:'clear'},docs:[]}}],users:[],intros:[],payments:[],active:{},gaps:{'PTR-0003':['Attach the signed Partner Agreement (signed by both sides).','Fill in the date both sides signed.']},website:[]};S.partnersUi={open:'PTR-0003',form:'PTR-0003'};const h=vPartners();S.partnersData=keep;S.partnersUi=ui;return h;});
 ok('the Partners screen shows the steps to Active, the company check and the documents',/Steps to Active/.test(r)&&/KYB-2026-AB12/.test(r)&&/Run the company check again/.test(r)&&/Signed Partner Agreement/.test(r)&&/data-pt="doc\|PTR-0003"/.test(r)&&/Attach the signed Partner Agreement/.test(r));
 ok('the form has owners and controllers, and the website listing under clause 9, and no typed check date or reference',/id="pt_ow"/.test(r)&&/id="pt_cn"/.test(r)&&/clause 9/.test(r)&&/id="pw_ap"/.test(r)&&!/id="pt_kb"/.test(r)&&!/id="pt_kr"/.test(r));
 const FK=await p.evaluate(()=>Object.keys(FIELD_HELP));
 ok('every new field has its ? help',['pt_ow','pt_cn','pk_how','pk_at','pk_rel','pd_kind','pw_ok','pw_nm','pw_ln','pw_url','pw_ap'].every(k=>FK.includes(k)));
 console.log('ERRORS',JSON.stringify(errs));if(errs.length)process.exitCode=1;await b.close();fs.unlinkSync(f);})();
