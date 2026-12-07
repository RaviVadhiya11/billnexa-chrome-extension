'use strict';
const BillExport=(()=>{
const W=1654,H=2339,M=112;
const enc=new TextEncoder();
function pdfBytes(images){
  if(!images.length)throw Error('No pages');
  const chunks=[],offsets=[0];let offset=0;
  function add(v){const b=typeof v==='string'?enc.encode(v):v;chunks.push(b);offset+=b.length;}
  function obj(id,body){offsets[id]=offset;add(id+' 0 obj\n');for(const part of body)add(part);add('\nendobj\n');}
  add('%PDF-1.4\n%');add(new Uint8Array([226,227,207,211,10]));
  const ids=images.map((_,i)=>3+i*3);
  obj(1,['<< /Type /Catalog /Pages 2 0 R >>']);
  obj(2,['<< /Type /Pages /Count '+images.length+' /Kids ['+ids.map(i=>i+' 0 R').join(' ')+'] >>']);
  images.forEach((image,i)=>{const id=ids[i],name='Im'+i,commands='q\n595.28 0 0 841.89 0 0 cm\n/'+name+' Do\nQ\n';
    obj(id,['<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /'+name+' '+(id+1)+' 0 R >> >> /Contents '+(id+2)+' 0 R >>']);
    obj(id+1,['<< /Type /XObject /Subtype /Image /Width '+image.width+' /Height '+image.height+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+image.bytes.length+' >>\nstream\n',image.bytes,'\nendstream']);
    obj(id+2,['<< /Length '+enc.encode(commands).length+' >>\nstream\n',commands,'endstream']);
  });
  const xref=offset;add('xref\n0 '+offsets.length+'\n0000000000 65535 f \n');for(let i=1;i<offsets.length;i++)add(String(offsets[i]).padStart(10,'0')+' 00000 n \n');add('trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n');
  const all=new Uint8Array(offset);let pos=0;for(const b of chunks){all.set(b,pos);pos+=b.length;}return all;
}
function wrap(ctx,text,width){const lines=[];for(const para of String(text??'').split('\n')){let line='';for(const ch of para){if(line&&ctx.measureText(line+ch).width>width){lines.push(line);line='';}line+=ch;}lines.push(line);}return lines;}
function image(src){return new Promise(resolve=>{if(!src)return resolve(null);const i=new Image();i.onload=()=>resolve(i);i.onerror=()=>resolve(null);i.src=src;});}
async function render(d){
 const [logo,sig]=await Promise.all([image(d.logo),image(d.signature)]);const accent={"saffron":"#b45309","navy":"#1e3a8a","mono":"#333333","emerald":"#047857","royal":"#6d28d9","ocean":"#0369a1","ruby":"#9f1239","slate":"#475569","teal":"#0f766e","gold":"#95641b"}[d.theme]||'#b45309';
 const total=BillCore.calculate(d.items,d.discount),money=v=>BillCore.money(v,d.currency);const pages=[];let canvas,ctx,y;
 function font(size,bold=false){ctx.font=(bold?'700 ':'400 ')+size+'px Arial, sans-serif';}
 function t(str,x,yy,size=30,bold=false,color='#182235',align='left'){font(size,bold);ctx.fillStyle=color;ctx.textAlign=align;ctx.fillText(String(str),x,yy);ctx.textAlign='left';}
 function block(str,x,yy,width,size=28,bold=false){font(size,bold);for(const line of wrap(ctx,str,width)){t(line,x,yy,size,bold);yy+=size*1.3;}return yy;}
 function rule(yy){ctx.fillStyle=accent;ctx.fillRect(M,yy,W-M*2,4);}
 function drawImg(img,x,yy,maxW,maxH){if(!img)return;const scale=Math.min(maxW/img.width,maxH/img.height);ctx.drawImage(img,x,yy,img.width*scale,img.height*scale);}
 function start(first){canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;ctx=canvas.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,W,H);pages.push(canvas);
 t(d.kind.toUpperCase(),W-M,155,55,true,accent,'right');t('# '+d.number,W-M,205,30,false,'#182235','right');t(d.date,W-M,245,28,false,'#182235','right');
 let top=150;if(first&&logo){drawImg(logo,M,105,260,120);top=270;}
 top=block(d.business,M,top,760,42,true);
 if(first){top=block(d.address,M,top+12,760);if(d.taxId)top=block('Tax ID: '+d.taxId,M,top,760);}
 y=Math.max(310,top+30);rule(y);y+=58;
 if(first){t(d.kind==='Purchase Order'?'SUPPLIER':d.kind==='Payment Receipt'?'RECEIVED FROM':d.kind==='Delivery Challan'?'DELIVER TO':'BILL TO',M,y,25,true,accent);y+=45;y=block(d.customer||'Customer',M,y,W-M*2,35,true);y=block(d.customerAddress,M,y+8,W-M*2);if(d.customerTaxId)y=block('Tax ID: '+d.customerTaxId,M,y,W-M*2);y+=30;}
 header();
 }
 const cols=[M,795,995,1150,W-M];
 function header(){ctx.fillStyle='#f4f3ef';ctx.fillRect(M,y-36,W-M*2,65);['Description','Qty','Rate','Tax','Amount'].forEach((s,i)=>t(s,cols[i],y+6,28,true,accent,i?'right':'left'));y+=55;}
 start(true);
 for(const line of total.lines){font(30);const lines=wrap(ctx,line.name,cols[1]-M-100);const rowH=Math.max(80,lines.length*39+22);if(y+rowH>H-170)start(false);lines.forEach((s,i)=>t(s,M,y+36+i*39));t(line.qty,cols[1],y+36,28,false,'#182235','right');t(money(Math.round(line.rate*100)),cols[2],y+36,26,false,'#182235','right');t(line.tax+'%',cols[3],y+36,28,false,'#182235','right');t(money(line.total),cols[4],y+36,28,true,'#182235','right');ctx.fillStyle='#e5e7eb';ctx.fillRect(M,y+rowH-1,W-M*2,2);y+=rowH;}
 if(y+360>H-160)start(false);y+=55;
 const pairs=[['Subtotal',total.subtotal],...(total.discount?[['Discount',-total.discount]]:[]),...(d.taxMode==='split'?[['CGST',BillCore.split(total.tax)[0]],['SGST',BillCore.split(total.tax)[1]]]:[['Tax',total.tax]]),['Total',total.total]];
 for(const [label,val] of pairs){const grand=label==='Total';if(grand)rule(y-35);t(label,950,y,grand?39:30,true,grand?accent:'#182235');t(money(val),W-M,y,grand?39:30,true,grand?accent:'#182235','right');y+=58;}
 for(const value of [d.payment?'Payment: '+d.payment:'',d.notes]){if(!value)continue;font(28);for(const line of wrap(ctx,value,W-M*2)){if(y+65>H-160)start(false);t(line,M,y+20,28);y+=39;}}
 if(sig){if(y+200>H-160)start(false);drawImg(sig,M,y+16,350,120);t('Authorized signature',M,y+160,26);}
 pages.forEach((p,i)=>{const c=p.getContext('2d');c.font='24px Arial';c.fillStyle='#647083';c.textAlign='right';c.fillText((i+1)+' / '+pages.length,W-M,H-65);});
 return pages;
}
async function jpeg(canvas){const blob=await new Promise((res,rej)=>canvas.toBlob(b=>b?res(b):rej(Error('Could not create image')),'image/jpeg',.94));return {blob,bytes:new Uint8Array(await blob.arrayBuffer()),width:canvas.width,height:canvas.height};}
return {pdfBytes,render,jpeg};})();
if(typeof module!=='undefined')module.exports=BillExport;
