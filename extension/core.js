'use strict';
const BillCore=(()=>{
const currencies=Object.freeze(["INR","USD","GBP","EUR","AED","SAR","AUD","CAD","SGD","JPY","CNY","CHF","NZD","ZAR","HKD","SEK","NOK","DKK","PLN","CZK","HUF","MXN","BRL","KRW","TWD","THB","MYR","IDR","PHP","VND","PKR","BDT","KWD","OMR","BHD","QAR"]);
const formats=new Map();
function formatter(currency){const code=currencies.includes(currency)?currency:'INR';if(!formats.has(code))formats.set(code,new Intl.NumberFormat('en',{style:'currency',currency:code}));return formats.get(code);}
function digits(currency){return formatter(currency).resolvedOptions().maximumFractionDigits;}
function factor(currency){return 10**digits(currency);}
function minor(value,currency){const n=Number(value);return Number.isFinite(n)?Math.round(n*factor(currency)):0;}
function decimal(value,currency){return (value/factor(currency)).toFixed(digits(currency));}
function step(currency){return String(1/factor(currency));}
function number(v,max=100000000){const n=Number(v);return Number.isFinite(n)?Math.max(0,Math.min(max,n)):0;}
function calculate(items,discountPct=0,currency='INR'){let subtotal=0,tax=0,discount=0;const pct=number(discountPct,100);const lines=items.map(i=>{const base=Math.round(number(i.qty,10000)*minor(number(i.rate),currency));const off=Math.round(base*pct/100),net=base-off;const t=Math.round(net*number(i.tax,100)/100);subtotal+=base;discount+=off;tax+=t;return {...i,base,discount:off,taxAmount:t,total:net+t};});return {lines,subtotal,discount,tax,total:subtotal-discount+tax};}
function money(value,currency){return formatter(currency).format(value/factor(currency));}
function split(tax){const first=Math.floor(tax/2);return [first,tax-first];}
return {calculate,money,split,currencies,digits,factor,minor,decimal,step};})();
if(typeof module!=='undefined')module.exports=BillCore;