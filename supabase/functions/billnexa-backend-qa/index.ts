const env=(n:string)=>Deno.env.get(n)||"";
const base=env("SUPABASE_URL"),service=env("SUPABASE_SERVICE_ROLE_KEY"),anon=env("SUPABASE_ANON_KEY");
const reply=(status:number,body:unknown)=>new Response(JSON.stringify(body),{status,headers:{"Content-Type":"application/json","Cache-Control":"no-store"}});
function bytes(s:string){return Uint8Array.from(atob(s.replaceAll("-","+").replaceAll("_","/").padEnd(Math.ceil(s.length/4)*4,"=")),c=>c.charCodeAt(0));}
function json(s:string){return JSON.parse(new TextDecoder().decode(bytes(s)));}
async function authorized(req:Request){
 const jwt=(req.headers.get("Authorization")||"").replace(/^Bearer /,"");if(jwt.length>12000)return false;
 const [h,p,s,...rest]=jwt.split(".");if(!h||!p||!s||rest.length)return false;
 const head=json(h),c=json(p),now=Math.floor(Date.now()/1000);
 if(head.alg!=="RS256"||typeof head.kid!=="string"||c.iss!=="https://token.actions.githubusercontent.com"||c.aud!=="billnexa-oneoff-backend-qa"||String(c.repository_id)!=="1486410459"||c.repository!=="RaviVadhiya11/billnexa-chrome-extension"||c.ref!=="refs/heads/main"||c.workflow_ref!=="RaviVadhiya11/billnexa-chrome-extension/.github/workflows/backend-qa.yml@refs/heads/main"||!["push","workflow_dispatch"].includes(c.event_name)||!Number.isFinite(c.exp)||c.exp<=now||!Number.isFinite(c.nbf)||c.nbf>now+30||!Number.isFinite(c.iat)||c.iat<now-600||c.iat>now+30)return false;
 const r=await fetch("https://token.actions.githubusercontent.com/.well-known/jwks");if(!r.ok)return false;
 const k=(await r.json()).keys.find((x:any)=>x.kid===head.kid&&x.kty==="RSA");if(!k)return false;
 const key=await crypto.subtle.importKey("jwk",k,{name:"RSASSA-PKCS1-v1_5",hash:"SHA-256"},false,["verify"]);
 return await crypto.subtle.verify("RSASSA-PKCS1-v1_5",key,bytes(s),new TextEncoder().encode(h+"."+p));
}
async function api(path:string,method:string,key:string,token:string,body?:unknown){const r=await fetch(base+path,{method,headers:{apikey:key,Authorization:"Bearer "+token,"Content-Type":"application/json",Prefer:"return=representation"},body:body===undefined?undefined:JSON.stringify(body)});const t=await r.text();let j:any=null;try{j=JSON.parse(t);}catch{}return {status:r.status,ok:r.ok,data:j};}
const cloud=(token:string,body:unknown)=>api("/functions/v1/billnexa-cloud","POST",anon,token,body);
Deno.serve(async(req)=>{
 if(req.method!=="POST")return reply(405,{error:"POST required"});
 if(Date.now()>=Date.parse("2026-12-07T10:00:00Z"))return reply(410,{error:"QA window closed"});
 try{if(!await authorized(req))return reply(401,{error:"Unauthorized"});}catch{return reply(401,{error:"Unauthorized"});}
 const results:Record<string,boolean>={},users:string[]=[],tokens:string[]=[];let failed="",clean=true;
 const test=(name:string,ok:unknown)=>{results[name]=!!ok;if(!ok)throw Error(name);};
 try{
  test("configured",!!base&&!!service&&!!anon);
  const sessions:any[]=[];
  for(let i=0;i<2;i++){
   const email="billnexa-qa-"+crypto.randomUUID()+"@example.com",password="Qa!"+crypto.randomUUID()+"z9";
   const created=await api("/auth/v1/admin/users","POST",service,service,{email,password,email_confirm:true});
   const id=created.data?.id||created.data?.user?.id;if(id)users.push(id);
   test("create_test_user_"+i,created.ok&&!!id);
   const login=await api("/auth/v1/token?grant_type=password","POST",anon,anon,{email,password});
   if(login.data?.access_token)tokens.push(login.data.access_token);
   test("real_password_login_"+i,login.ok&&!!login.data?.access_token&&login.data?.user?.id===id&&!!login.data?.user?.email_confirmed_at);
   sessions.push({id,token:login.data.access_token});
  }
  const [a,b]=sessions;
  const unauthorized=await cloud(anon,{action:"status"});test("reject_unauthenticated",unauthorized.status===401||unauthorized.status===403);
  const state=await cloud(a.token,{action:"status"});test("live_membership_status",state.ok&&state.data?.premium===false&&state.data?.paymentsEnabled===false);
  const payload={history:[{id:"QA-001",items:[{name:"Synthetic test",qty:1,rate:100,tax:0}]}],catalog:[],draft:null};
  const save=await cloud(a.token,{action:"backup",payload});test("real_cloud_save",save.ok&&save.data?.saved===true);
  const path="/rest/v1/billnexa_cloud_backups?select=payload,updated_at&user_id=eq."+encodeURIComponent(a.id);
  const read=await api(path,"GET",anon,a.token);test("real_cloud_read",read.ok&&read.data?.length===1&&read.data[0].payload?.history?.[0]?.id==="QA-001");
  const other=await api(path,"GET",anon,b.token);test("cross_account_read_blocked",other.ok&&other.data?.length===0);
  const otherDelete=await api(path,"DELETE",anon,b.token);const check=await api(path,"GET",anon,a.token);test("cross_account_delete_blocked",otherDelete.ok&&check.ok&&check.data?.length===1);
  const direct=await api("/rest/v1/billnexa_cloud_backups","POST",anon,b.token,{user_id:b.id,payload});test("direct_client_write_blocked",direct.status===401||direct.status===403);
  const oversized=await cloud(a.token,{action:"backup",payload:{history:[],catalog:[],draft:"x".repeat(240001)}});test("free_backup_limit",oversized.status===413);
  const removed=await api(path,"DELETE",anon,a.token);const empty=await api(path,"GET",anon,a.token);test("real_cloud_delete",removed.ok&&empty.ok&&empty.data?.length===0);
 }catch(e){failed=e instanceof Error?e.message:"unknown";}
 finally{
  for(const t of tokens){try{const r=await api("/auth/v1/logout?scope=global","POST",anon,t);if(!r.ok)clean=false;}catch{clean=false;}}
  for(const id of users){try{const r=await api("/auth/v1/admin/users/"+encodeURIComponent(id),"DELETE",service,service);if(!r.ok)clean=false;}catch{clean=false;}}
  results.synthetic_account_cleanup=clean;
 }
 return reply(failed||!clean?500:200,{passed:!failed&&clean,results,failed:failed||null,realPaymentCreated:false,emailDeliveryTested:false});
});
