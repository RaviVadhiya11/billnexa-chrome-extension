const env=(k:string)=>Deno.env.get(k)||"";
const url=env("SUPABASE_URL"), service=env("SUPABASE_SERVICE_ROLE_KEY"), anon=env("SUPABASE_ANON_KEY");
const cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS","Cache-Control":"no-store"};
const respond=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers:{...cors,"Content-Type":"application/json"}});
class Fail extends Error{constructor(public status:number,message:string){super(message);}}
const check=(yes:unknown,status:number,message:string)=>{if(!yes)throw new Fail(status,message);};
const headers={apikey:service,Authorization:"Bearer "+service,"Content-Type":"application/json"};
async function db(path:string,method="GET",body?:unknown,prefer?:string){const r=await fetch(url+"/rest/v1/"+path,{method,headers:{...headers,...(prefer?{Prefer:prefer}:{})},body:body===undefined?undefined:JSON.stringify(body)});if(!r.ok)throw new Fail(503,"Storage unavailable");const text=await r.text();return text?JSON.parse(text):null;}
// Public plan identifiers; no merchant credentials are stored in source.
const plans=()=>({monthly:env("BILLNEXA_PAYPAL_MONTHLY_PLAN")||"P-60A03108RX6130744NMLBUIQ",yearly:env("BILLNEXA_PAYPAL_YEARLY_PLAN")||"P-7F931998594790051NMLBU6Q"});
const returnUrl=()=>env("BILLNEXA_CHECKOUT_RETURN_URL")||"https://ravivadhiya11.github.io/billnexa-chrome-extension/";
const configured=()=>!!env("BILLNEXA_PAYPAL_CLIENT_ID")&&!!env("BILLNEXA_PAYPAL_SECRET")&&!!env("BILLNEXA_PAYPAL_WEBHOOK_ID")&&!!plans().monthly&&!!plans().yearly&&/^https:\/\//.test(returnUrl());
const enabled=()=>configured()&&env("BILLNEXA_PAYMENTS_ENABLED")==="true";
const testAllowed=(email:unknown)=>{const allowed=env("BILLNEXA_TEST_EMAIL").trim().toLowerCase();return configured()&&!!allowed&&typeof email==="string"&&email.trim().toLowerCase()===allowed;};
const pp="https://api-m.paypal.com";
async function paypal(path:string,method="GET",body?:unknown,requestId?:string){const basic=btoa(env("BILLNEXA_PAYPAL_CLIENT_ID")+":"+env("BILLNEXA_PAYPAL_SECRET"));const token=await fetch(pp+"/v1/oauth2/token",{method:"POST",headers:{Authorization:"Basic "+basic,"Content-Type":"application/x-www-form-urlencoded"},body:"grant_type=client_credentials"});check(token.ok,503,"Payment service unavailable");const {access_token}=await token.json();const r=await fetch(pp+path,{method,headers:{Authorization:"Bearer "+access_token,"Content-Type":"application/json",...(requestId?{"PayPal-Request-Id":requestId}:{})},body:body===undefined?undefined:JSON.stringify(body)});if(!r.ok)throw new Fail(503,"Payment service unavailable");return r.status===204?null:await r.json();}
async function record(uid:string){const rows=await db("billnexa_subscriptions?user_id=eq."+uid+"&select=*");return rows[0]||null;}
async function details(row:any,uid:string){if(!row?.paypal_id)return null;const d=await paypal("/v1/billing/subscriptions/"+encodeURIComponent(row.paypal_id));check(d.custom_id===uid&&d.plan_id===plans()[row.plan_key as "monthly"|"yearly"],403,"Subscription verification failed");return d;}
function premium(d:any){const last=Date.parse(d?.billing_info?.last_payment?.time||""),next=Date.parse(d?.billing_info?.next_billing_time||"");return d?.status==="ACTIVE"&&Number.isFinite(last)&&last<=Date.now()&&next>Date.now()&&Number(d?.billing_info?.last_payment?.amount?.value)>0&&Number(d?.billing_info?.outstanding_balance?.value||0)===0;}
async function verifiedPremium(d:any){if(!premium(d))return false;const last=d.billing_info.last_payment;const paidAt=Date.parse(last.time);const minimum=d.plan_id===plans().monthly?2.99:d.plan_id===plans().yearly?19.99:Infinity;if(last.amount?.currency_code!=="USD"||Number(last.amount?.value)<minimum)return false;const start=new Date(paidAt-86400000).toISOString(),end=new Date(Math.min(Date.now(),paidAt+86400000)).toISOString();const ledger=await paypal("/v1/billing/subscriptions/"+encodeURIComponent(d.id)+"/transactions?start_time="+encodeURIComponent(start)+"&end_time="+encodeURIComponent(end));const matches=(ledger.transactions||[]).filter((t:any)=>Math.abs(Date.parse(t.time)-paidAt)<=600000&&t.amount_with_breakdown?.gross_amount?.currency_code==="USD"&&Number(t.amount_with_breakdown.gross_amount.value)===Number(last.amount.value));if(matches.length!==1||matches[0].status!=="COMPLETED")return false;const rows=await db("billnexa_webhook_events?subscription_id=eq."+encodeURIComponent(d.id)+"&event_type=in.(PAYMENT.SALE.REFUNDED,PAYMENT.SALE.REVERSED,BILLING.SUBSCRIPTION.PAYMENT.FAILED)&order=event_time.desc&limit=1&select=event_time");return !rows.length||Date.parse(rows[0].event_time)<Date.parse(d.billing_info.last_payment.time);}
function approval(d:any){const link=d?.links?.find((l:any)=>l.rel==="approve")?.href;try{const u=new URL(link);return u.protocol==="https:"&&(u.hostname==="www.paypal.com"||u.hostname==="paypal.com")?u.href:null;}catch{return null;}}
async function validPlan(key:"monthly"|"yearly"){const plan=await paypal("/v1/billing/plans/"+encodeURIComponent(plans()[key]));const cycles=plan.billing_cycles||[],c=cycles[0];check(plan.status==="ACTIVE"&&cycles.length===1&&c?.tenure_type==="REGULAR"&&c?.total_cycles===0&&c?.frequency?.interval_count===1&&c?.frequency?.interval_unit===(key==="monthly"?"MONTH":"YEAR")&&c?.pricing_scheme?.fixed_price?.currency_code==="USD"&&Number(c?.pricing_scheme?.fixed_price?.value)===(key==="monthly"?2.99:19.99)&&Number(plan.payment_preferences?.setup_fee?.value||0)===0,503,"Plan configuration does not match displayed price");}
const requiredEvents=["BILLING.SUBSCRIPTION.CREATED","BILLING.SUBSCRIPTION.ACTIVATED","BILLING.SUBSCRIPTION.UPDATED","BILLING.SUBSCRIPTION.CANCELLED","BILLING.SUBSCRIPTION.EXPIRED","BILLING.SUBSCRIPTION.SUSPENDED","BILLING.SUBSCRIPTION.PAYMENT.FAILED","PAYMENT.SALE.COMPLETED","PAYMENT.SALE.REFUNDED","PAYMENT.SALE.REVERSED"];
async function diagnostics(){
const result={credentialsConfigured:!!env("BILLNEXA_PAYPAL_CLIENT_ID")&&!!env("BILLNEXA_PAYPAL_SECRET"),webhookIdConfigured:!!env("BILLNEXA_PAYPAL_WEBHOOK_ID"),liveApiVerified:false,monthlyPlanVerified:false,yearlyPlanVerified:false,webhookUrlVerified:false,missingEvents:requiredEvents.slice(),paymentsEnabled:enabled(),readyForControlledTest:false};
if(!result.credentialsConfigured)return result;
try{const token=await fetch(pp+"/v1/oauth2/token",{method:"POST",headers:{Authorization:"Basic "+btoa(env("BILLNEXA_PAYPAL_CLIENT_ID")+":"+env("BILLNEXA_PAYPAL_SECRET")),"Content-Type":"application/x-www-form-urlencoded"},body:"grant_type=client_credentials"});result.liveApiVerified=token.ok;await token.body?.cancel();}catch{}
if(!result.liveApiVerified)return result;
try{await validPlan("monthly");result.monthlyPlanVerified=true;}catch{}
try{await validPlan("yearly");result.yearlyPlanVerified=true;}catch{}
if(result.webhookIdConfigured){try{const w=await paypal("/v1/notifications/webhooks/"+encodeURIComponent(env("BILLNEXA_PAYPAL_WEBHOOK_ID")));result.webhookUrlVerified=w.url===url+"/functions/v1/billnexa-paypal-webhook";const names=new Set((w.event_types||[]).map((e:any)=>e.name));result.missingEvents=names.has("*")?[]:requiredEvents.filter(e=>!names.has(e));}catch{}}
result.readyForControlledTest=result.liveApiVerified&&result.monthlyPlanVerified&&result.yearlyPlanVerified&&result.webhookUrlVerified&&result.missingEvents.length===0;return result;
}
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

Deno.serve(async(req)=>{
if(req.method!=="POST")return respond({error:"POST required"},405);
if(Date.now()>=Date.parse("2026-12-07T18:00:00Z"))return respond({error:"QA window closed"},410);
try{if(!await authorized(req))return respond({error:"Unauthorized"},401);}catch{return respond({error:"Unauthorized"},401);}
try{
const configuration=await diagnostics();
const rows=await db("billnexa_subscriptions?select=user_id,paypal_id,plan_key&limit=100");
const states:Record<string,number>={};let verifiedPaid=0,unverified=0;
for(const row of rows){if(!row.paypal_id)continue;try{const d=await details(row,row.user_id);const k=String(d.status||"UNKNOWN");states[k]=(states[k]||0)+1;if(await verifiedPremium(d))verifiedPaid++;}catch{unverified++;}}
const passed=configuration.readyForControlledTest&&configuration.paymentsEnabled&&unverified===0;
return respond({passed,configuration,subscriptionStates:states,verifiedPaid,unverified,realPaymentCreated:false},passed?200:503);
}catch{return respond({passed:false,realPaymentCreated:false,error:"Read-only verification unavailable"},503);}
});
