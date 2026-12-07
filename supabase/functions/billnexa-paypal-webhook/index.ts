const env=(name:string)=>Deno.env.get(name)||"";
const response=(status:number,body:unknown)=>new Response(JSON.stringify(body),{status,headers:{"Content-Type":"application/json","Cache-Control":"no-store"}});
const events=new Set(["BILLING.SUBSCRIPTION.CREATED","BILLING.SUBSCRIPTION.ACTIVATED","BILLING.SUBSCRIPTION.UPDATED","BILLING.SUBSCRIPTION.EXPIRED","BILLING.SUBSCRIPTION.CANCELLED","BILLING.SUBSCRIPTION.SUSPENDED","BILLING.SUBSCRIPTION.PAYMENT.FAILED","PAYMENT.SALE.COMPLETED","PAYMENT.SALE.REFUNDED","PAYMENT.SALE.REVERSED"]);
const pp="https://api-m.paypal.com";
const dbUrl=env("SUPABASE_URL")+"/rest/v1/", service=env("SUPABASE_SERVICE_ROLE_KEY");
const dbHeaders={apikey:service,Authorization:"Bearer "+service,"Content-Type":"application/json"};
Deno.serve(async(req)=>{
 if(req.method!=="POST")return response(405,{error:"POST required"});
 const id=env("BILLNEXA_PAYPAL_WEBHOOK_ID"),client=env("BILLNEXA_PAYPAL_CLIENT_ID"),secret=env("BILLNEXA_PAYPAL_SECRET");
 if(!id||!client||!secret)return response(503,{error:"Webhook configuration pending"});
 try{
 const sig:Record<string,string>={};
 for(const name of ["auth_algo","cert_url","transmission_id","transmission_sig","transmission_time"]){const v=req.headers.get("paypal-"+name.replaceAll("_","-"));if(!v||v.length>8192)return response(400,{error:"Missing verification headers"});sig[name]=v;}
 const raw=await req.text();if(new TextEncoder().encode(raw).length>262144)return response(413,{error:"Payload too large"});
 let event:any;try{event=JSON.parse(raw);}catch{return response(400,{error:"Invalid JSON"});}
 if(!event||typeof event.id!=="string"||event.id.length>128||typeof event.event_type!=="string"||!Number.isFinite(Date.parse(event.create_time)))return response(400,{error:"Invalid event"});
 if(!events.has(event.event_type))return response(200,{ignored:true});
 const tok=await fetch(pp+"/v1/oauth2/token",{method:"POST",headers:{Authorization:"Basic "+btoa(client+":"+secret),"Content-Type":"application/x-www-form-urlencoded"},body:"grant_type=client_credentials"});
 if(!tok.ok)return response(503,{error:"Verification unavailable"});const {access_token}=await tok.json();
 const auth={Authorization:"Bearer "+access_token,"Content-Type":"application/json"};
 const verify=await fetch(pp+"/v1/notifications/verify-webhook-signature",{method:"POST",headers:auth,body:JSON.stringify({...sig,webhook_id:id,webhook_event:event})});
 if(!verify.ok)return response(503,{error:"Verification unavailable"});
 if((await verify.json()).verification_status!=="SUCCESS")return response(403,{error:"Signature invalid"});
 let sub=event.event_type.startsWith("BILLING.SUBSCRIPTION.")?event.resource?.id:event.resource?.billing_agreement_id;
 if(!sub&&typeof event.resource?.sale_id==="string"&&/^[A-Za-z0-9-]{1,128}$/.test(event.resource.sale_id)){const sale=await fetch(pp+"/v1/payments/sale/"+encodeURIComponent(event.resource.sale_id),{headers:auth});if(!sale.ok)return response(503,{error:"Sale lookup unavailable"});sub=(await sale.json()).billing_agreement_id;}
 if(typeof sub!=="string"||!/^I-[A-Za-z0-9-]{1,126}$/.test(sub))return response(200,{ignored:true});
 const match=await fetch(dbUrl+"billnexa_subscriptions?paypal_id=eq."+encodeURIComponent(sub)+"&select=paypal_id",{headers:dbHeaders});
 if(!match.ok)return response(503,{error:"Storage unavailable"});
 if(!(await match.json()).length)return response(200,{ignored:true});
 const save=await fetch(dbUrl+"billnexa_webhook_events?on_conflict=event_id",{method:"POST",headers:{...dbHeaders,Prefer:"resolution=ignore-duplicates,return=minimal"},body:JSON.stringify({event_id:event.id,event_type:event.event_type,subscription_id:sub,event_time:new Date(event.create_time).toISOString()})});
 if(!save.ok)return response(503,{error:"Storage unavailable"});
 return response(200,{received:true});
 }catch{return response(503,{error:"Webhook processing unavailable"});}
});
