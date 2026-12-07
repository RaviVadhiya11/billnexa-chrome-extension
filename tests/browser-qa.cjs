const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const os=require('node:os');
const path=require('node:path');
(async()=>{
 const root=path.resolve('extension'),profile=await fs.mkdtemp(path.join(os.tmpdir(),'billnexa-qa-'));
 const context=await chromium.launchPersistentContext(profile,{channel:'chromium',headless:true,args:['--disable-extensions-except='+root,'--load-extension='+root],acceptDownloads:true,viewport:{width:1440,height:1050}});
 try{
 let p=context.pages()[0];await p.goto('chrome://extensions/');
 const id=await p.evaluate(()=>{const m=document.querySelector('extensions-manager');const l=m.shadowRoot.querySelector('extensions-item-list');return [...l.shadowRoot.querySelectorAll('extensions-item')].find(x=>x.data?.name.includes('BillNexa'))?.id;});
 assert.ok(id,'Extension must be installed');const errors=[];
 await p.goto('chrome-extension://'+id+'/popup.html');
 const [studio]=await Promise.all([context.waitForEvent('page'),p.locator('#open').click()]);p=studio;await p.waitForLoadState();p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());p.setDefaultTimeout(10000);
 console.log('PASS actual extension installation and popup launch');
 const until=async(fn,label)=>{const end=Date.now()+10000;while(Date.now()<end){if(await fn())return;await new Promise(r=>setTimeout(r,100));}throw new Error('Timed out: '+label);};
 const fill=(s,v)=>p.locator(s).fill(v);const click=s=>p.locator(s).click();const read=s=>p.locator(s).innerText();
 await fill('[name=business]','Demo Retail');await fill('[name=customer]','QA Customer');await fill('[name=number]','BN-TEST-001');await fill('[data-key=name]','Sample item');await fill('[data-key=qty]','2');await fill('[data-key=rate]','100');await fill('[data-key=tax]','18');await p.locator('[name=taxMode]').selectOption('split');assert.match(await read('.grand'),/236\.00/);assert.match(await read('.totals'),/18\.00/);console.log('PASS live tax calculation');
 await click('#drawSignature');let b=await p.locator('#signPad').boundingBox();await p.mouse.move(b.x+30,b.y+30);await p.mouse.down();await p.mouse.move(b.x+150,b.y+80,{steps:6});await p.mouse.up();await click('#signUse');assert.equal(await p.locator('#paper .sig').count(),1);console.log('PASS signature pad');
 await p.locator('#logo').setInputFiles(path.join(root,'icons/128.png'));await p.locator('#paper .logo').waitFor();
 await click('#form button[type=submit]');assert.equal(await read('#count'),'1');assert.match(await read('#reports'),/236\.00/);console.log('PASS logo, save and sales summary');
 await fs.mkdir('qa-output',{recursive:true});let backup;
 for(const key of ['pdf','jpg','backup','csv']){
 const [d]=await Promise.all([p.waitForEvent('download'),click('#'+key)]);const name=path.join('qa-output',d.suggestedFilename());await d.saveAs(name);const buf=await fs.readFile(name);
 if(key==='pdf'){assert.equal(buf.subarray(0,8).toString(),'%PDF-1.4');assert.ok(buf.includes(Buffer.from('/Count 1')));}
 if(key==='jpg'){assert.equal(buf.readUInt16BE(0),0xffd8);assert.equal(buf.readUInt16BE(buf.length-2),0xffd9);const decoded=await p.evaluate(async a=>{const img=await createImageBitmap(new Blob([new Uint8Array(a)],{type:'image/jpeg'}));return [img.width,img.height];},Array.from(buf));assert.deepEqual(decoded,[1654,2339]);}
 if(key==='backup'){backup=name;assert.equal(JSON.parse(buf.toString()).history.length,1);}
 if(key==='csv')assert.match(buf.toString(),/236\.00/);
 console.log('PASS actual '+key+' download');
 }
 await click('#themeToggle');await p.reload();assert.equal(await read('#count'),'1');assert.ok(await p.locator('body').evaluate(x=>x.classList.contains('dark')));await fill('#search','no-such');assert.match(await read('#history'),/No matching/);await fill('#search','TEST');assert.match(await read('#history'),/BN-TEST-001/);console.log('PASS persistence, dark mode, search');
 await click('#wipe');assert.equal(await read('#count'),'0');await p.locator('#restoreFile').setInputFiles(backup);await until(async()=>await read('#count')==='1','restored bill count');console.log('PASS local clear and restore');
 await fs.mkdir('store-screenshots',{recursive:true});await p.setViewportSize({width:1280,height:800});await p.evaluate(()=>window.scrollTo(0,0));await p.screenshot({path:'store-screenshots/01-billing-studio.png',scale:'css'});
 let snapshot=null;
 await p.route('https://*.supabase.co/**',async route=>{const r=route.request(),u=r.url(),body=r.method()==='POST'?r.postDataJSON():null;let data={};
 if(u.includes('/auth/v1/signup'))data={user:{id:'test-user'}};
 else if(u.includes('/auth/v1/token'))data={access_token:'fake-test',expires_in:3600,user:{id:'test-user',email:'qa@example.invalid',email_confirmed_at:'2026-12-07'}};
 else if(u.includes('/functions/v1/billnexa-cloud')){if(body.action==='status')data={paymentsEnabled:false,premium:false,subscriptionStatus:null};else if(body.action==='backup'){snapshot=body.payload;data={saved:true};}}
 else if(u.includes('/rest/v1/billnexa_cloud_backups')){if(r.method()==='GET')data=snapshot?[{payload:snapshot,updated_at:'2026-12-07'}]:[];else if(r.method()==='DELETE')snapshot=null;}
 await route.fulfill({status:200,json:data,headers:{'access-control-allow-origin':'*'}});
 });
 await click('#account');assert.ok(await p.locator('#authForm').isVisible());await click('#bnSignupTab');await fill('#accountEmail','qa@example.invalid');await fill('#accountPassword','FakeTestPassword99!');await fill('#bnConfirmPassword','WrongPassword99!');assert.equal(await p.locator('#bnConfirmPassword').evaluate(x=>x.checkValidity()),false);await fill('#bnConfirmPassword','FakeTestPassword99!');await click('#bnShowPassword');assert.equal(await p.locator('#accountPassword').getAttribute('type'),'text');await click('#bnShowPassword');await p.screenshot({path:'qa-output/signup.png'});await p.screenshot({path:'store-screenshots/02-signup.png',scale:'css'});await click('#signUp');await until(async()=> (await read('#accountStatus')).includes('Check your email'),'signup response');
 await click('#bnResend');await until(async()=> (await read('#accountStatus')).includes('Verification email requested'),'resend response');await p.screenshot({path:'qa-output/login.png'});await p.screenshot({path:'store-screenshots/03-login.png',scale:'css'});await fill('#accountPassword','FakeTestPassword99!');await click('#authForm button[type=submit]');await until(async()=>await read('#accountStatus')==='Signed in.','login response');assert.ok(await p.locator('#buyMonthly').isDisabled());assert.ok(await p.locator('#buyYearly').isDisabled());await p.screenshot({path:'qa-output/account.png'});await p.screenshot({path:'store-screenshots/04-account.png',scale:'css'});console.log('PASS signup/login, confirmation mismatch, password visibility, resend and disabled premium UI (mock network)');
 const waitStatus=s=>until(async()=>await read('#accountStatus')===s,s);
 await click('#cloudSave');await waitStatus('Cloud backup saved.');assert.ok(snapshot);await click('#cloudRestore');await waitStatus('Cloud backup restored.');await click('#cloudDelete');await waitStatus('Cloud backup deleted.');assert.equal(snapshot,null);await click('#signOut');await p.locator('#authForm').waitFor({state:'visible'});console.log('PASS cloud backup/restore/delete and logout UI (mock network)');
 await click('#accountClose');await p.screenshot({path:'qa-output/studio.png',fullPage:true});assert.deepEqual(errors,[]);console.log('PASS zero uncaught page errors');
 }finally{await context.close();await fs.rm(profile,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});
