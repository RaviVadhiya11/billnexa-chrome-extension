'use strict';
const BillCore=(()=>{
function number(v,max=100000000){const n=Number(v);return Number.isFinite(n)?Math.max(0,Math.min(max,n)):0;}
function calculate(items){let subtotal=0,tax=0;const lines=items.map(i=>{const base=Math.round(number(i.qty,10000)*Math.round(number(i.rate)*100));const t=Math.round(base*number(i.tax,100)/100);subtotal+=base;tax+=t;return {...i,base,taxAmount:t,total:base+t};});return {lines,subtotal,tax,total:subtotal+tax};}
function money(cents,currency){return new Intl.NumberFormat('en',{style:'currency',currency:['INR','USD','EUR','GBP'].includes(currency)?currency:'INR'}).format(cents/100);}
function split(tax){const first=Math.floor(tax/2);return [first,tax-first];}
return {calculate,money,split};})();
if(typeof module!=='undefined')module.exports=BillCore;