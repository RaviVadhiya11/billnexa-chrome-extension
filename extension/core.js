'use strict';
const BillCore=(()=>{
function number(v,max=100000000){const n=Number(v);return Number.isFinite(n)?Math.max(0,Math.min(max,n)):0;}
function calculate(items,discountPct=0){let subtotal=0,tax=0,discount=0;const pct=number(discountPct,100);const lines=items.map(i=>{const base=Math.round(number(i.qty,10000)*Math.round(number(i.rate)*100));const off=Math.round(base*pct/100),net=base-off;const t=Math.round(net*number(i.tax,100)/100);subtotal+=base;discount+=off;tax+=t;return {...i,base,discount:off,taxAmount:t,total:net+t};});return {lines,subtotal,discount,tax,total:subtotal-discount+tax};}
function money(cents,currency){return new Intl.NumberFormat('en',{style:'currency',currency:['INR','USD','EUR','GBP'].includes(currency)?currency:'INR'}).format(cents/100);}
function split(tax){const first=Math.floor(tax/2);return [first,tax-first];}
return {calculate,money,split};})();
if(typeof module!=='undefined')module.exports=BillCore;