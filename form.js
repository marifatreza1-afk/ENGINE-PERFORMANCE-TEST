// Membaca dan mengisi form .docx (tabel) tanpa mengubah tata letaknya
const W='http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const kids=(n,t)=>n?[...n.children].filter(c=>c.namespaceURI===W&&c.localName===t):[];
const kid=(n,t)=>kids(n,t)[0];
const txt=n=>[...n.getElementsByTagNameNS(W,'t')].map(t=>t.textContent).join('').replace(/\s+/g,' ').trim();
const val=n=>n&&n.getAttributeNS(W,'val');
function cells(tr){
  let col=+val(kid(kid(tr,'trPr'),'gridBefore'))||0;
  const list=[...tr.children].flatMap(n=>{if(n.localName==='tc')return[{tc:n}];if(n.localName!=='sdt')return[];
    const choices=[...n.getElementsByTagNameNS(W,'listItem')].map(i=>i.getAttributeNS(W,'value')).filter(v=>v&&v!=='Pilih salah satu');
    return kids(kid(n,'sdtContent'),'tc').map(tc=>({tc,choices,sdt:n}))});
  return list.map(({tc,choices,sdt})=>{const p=kid(tc,'tcPr'),span=+val(kid(p,'gridSpan'))||1,vm=kid(p,'vMerge'),sh=kid(p,'shd');
    const fill=sh?sh.getAttributeNS(W,'fill'):null;
    const c={tc,col,span,cont:!!vm&&val(vm)!=='restart',shaded:!!fill&&!/^(auto|ffffff)$/i.test(fill),text:txt(tc),choices,sdt};col+=span;return c});
}
function parseFields(xml){
  const fields=[],add=(c,id,group,label,column,labelCell)=>fields.push({id,group,label,column,tc:c.tc,labelCell,text:c.text,goodFail:c.text==='Good / Fail',choices:c.choices,sdt:c.sdt});
  [...xml.getElementsByTagNameNS(W,'tbl')].forEach((tbl,ti)=>{
    const width=kids(kid(tbl,'tblGrid'),'gridCol').map(g=>+g.getAttributeNS(W,'w'));
    const rows=kids(tbl,'tr').map(cells),all=rows.flat().map(c=>c.text).join('|');
    if(/NAMA KAPAL/i.test(all)){rows.forEach((r,ri)=>r.forEach((c,i)=>{if(c.text===':'&&r[i+1]&&!r[i+1].text)add(r[i+1],`${ti}.${ri}.${i+1}`,'Data kapal',r[i-1].text,'Isi',r[i-1].tc)}));return}
    if(rows[0]&&/^Catatan/i.test(rows[0][0].text)){rows.forEach((r,ri)=>{const n=rows[ri+1];if(/^Catatan/i.test(r[0].text)&&n&&!n[0].text)add(n[0],`${ti}.${ri+1}.0`,'Catatan',r[0].text,'Isi',r[0].tc)});return}
    const h=rows.findIndex(r=>r.some(c=>/^(SATUAN|ITEM|URAIAN)$/i.test(c.text)||/^ITEM PEMERIKSAAN$/i.test(c.text)));
    if(h<0)return;
    let section=h>0?rows[0][0].text:'',end=h+1;
    while(rows[end]&&rows[end][0].cont)end++;
    const names=[];rows.slice(h,end).forEach(r=>r.forEach(c=>{if(c.text)for(let k=0;k<c.span;k++)names[c.col+k]=c.text}));
    const isLabel=k=>/^(SISTEM|URAIAN)$|^ITEM/i.test(names[k]||'');
    const hasSystem=/^SISTEM$/i.test(names[0]||'');
    let system='',item='';
    rows.slice(end).forEach((r,n)=>{
      const ri=end+n;
      if(r.length===1&&r[0].text){section=r[0].text;system='';return}
      if(hasSystem&&r[0].col===0&&r[0].text&&!r[0].cont)system=r[0].text;
      const lab=r.filter(c=>isLabel(c.col)&&!(hasSystem&&c.col===0));
      const main=lab.find(c=>c.col===(hasSystem?1:0));
      if(main&&main.text)item=main.text;
      const label=[item,...lab.filter(c=>c!==main).map(c=>c.text)].filter(Boolean).join(' - ');
      r.forEach((c,i)=>{
        if(isLabel(c.col)||c.cont||c.shaded||!(c.choices||c.text===''||/:$|^\d\.$|^Good \/ Fail$/.test(c.text)))return;
        const set=[...new Set(names.slice(c.col,c.col+c.span).filter((x,k)=>x&&width[c.col+k]>50))];
        let column=set.length>2?'Isi':set.join(' / ');
        if(/:$/.test(c.text))column=c.text.replace(/\s*:$/,'');
        if(/^\d\.$/.test(c.text))column='Titik '+c.text[0];
        const engine=r.find(x=>/^AE I+$/.test(x.text));if(engine&&column==='Isi')column=engine.text;
        add(c,`${ti}.${ri}.${i}`,[section,system].filter(Boolean).join(' › '),label,column,(main||r[0]).tc);
      });
    });
  });
  return fields;
}
function el(doc,name,attrs){const e=doc.createElementNS(W,'w:'+name);for(const k in attrs||{})e.setAttributeNS(W,'w:'+k,attrs[k]);return e}
function run(doc,base,text,strike){
  const r=el(doc,'r'),rp=el(doc,'rPr');
  if(base)for(const c of base.children)if(['rFonts','sz','szCs','lang'].includes(c.localName))rp.append(c.cloneNode(true));
  if(strike)rp.insertBefore(el(doc,'strike'),[...rp.children].find(c=>c.localName!=='rFonts')||null);
  const t=el(doc,'t');t.textContent=text;t.setAttribute('xml:space','preserve');r.append(rp,t);return r;
}
function setCell(doc,f,value){
  let p=kid(f.tc,'p');if(!p){p=el(doc,'p');f.tc.append(p)}
  const src=f.text?f.tc:f.labelCell,first=src&&src.getElementsByTagNameNS(W,'r')[0];
  const base=first?kid(first,'rPr'):kid(kid(p,'pPr'),'rPr');
  if(f.choices){
    for(const c of [...f.tc.getElementsByTagNameNS(W,'r')])c.remove();
    for(const c of [...f.sdt.getElementsByTagNameNS(W,'showingPlcHdr')])c.remove();
    const b=f.labelCell.getElementsByTagNameNS(W,'r')[0];p.append(run(doc,b&&kid(b,'rPr'),value));
  }else if(f.goodFail){
    for(const c of [...f.tc.getElementsByTagNameNS(W,'r')])c.remove();
    p.append(run(doc,base,'Good',value!=='Good'),run(doc,base,' / '),run(doc,base,'Fail',value!=='Fail'));
  }else p.append(run(doc,base,(f.text?' ':'')+value));
}
async function fillDocx(bytes,entries){
  const zip=await JSZip.loadAsync(bytes),path='word/document.xml';
  const doc=new DOMParser().parseFromString(await zip.file(path).async('string'),'application/xml');
  const fields=parseFields(doc),photos=[];
  for(const f of fields){const e=entries[f.id];if(!e)continue;if(e.value)setCell(doc,f,e.value);if(e.foto)photos.push({f,e})}
  let xml=new XMLSerializer().serializeToString(doc);
  if(photos.length){
    const esc=s=>s.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
    const para=(t,extra='')=>`<w:p><w:pPr>${extra}</w:pPr><w:r><w:t xml:space="preserve">${esc(t)}</w:t></w:r></w:p>`;
    let body=para('LAMPIRAN FOTO','<w:pageBreakBefore/><w:jc w:val="center"/>'),rels='';
    photos.forEach(({f,e},i)=>{
      const rid='rIdFoto'+i,k=2160000/Math.max(e.w,e.h),cx=Math.round(e.w*k),cy=Math.round(e.h*k);
      zip.file(`word/media/foto${i}.jpg`,e.foto.split(',')[1],{base64:true});
      rels+=`<Relationship Id="${rid}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/foto${i}.jpg"/>`;
      body+=para(`${i+1}. ${f.group} - ${f.label} (${f.column})${e.value?': '+e.value:''}`,'<w:keepNext/>')+
        `<w:p><w:r><w:drawing><wp:inline xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${900+i}" name="Foto ${i+1}"/><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="${900+i}" name="foto${i}.jpg"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" r:embed="${rid}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`;
    });
    const at=xml.lastIndexOf('<w:sectPr');xml=xml.slice(0,at)+body+xml.slice(at);
    const rp='word/_rels/document.xml.rels';
    zip.file(rp,(await zip.file(rp).async('string')).replace('</Relationships>',rels+'</Relationships>'));
    const ct='[Content_Types].xml';let types=await zip.file(ct).async('string');
    if(!/Extension="jpg"/i.test(types))zip.file(ct,types.replace('</Types>','<Default Extension="jpg" ContentType="image/jpeg"/></Types>'));
  }
  zip.file(path,xml);
  for(const k in zip.files)if(zip.files[k].dir)delete zip.files[k];
  return zip.generateAsync({type:'blob',compression:'DEFLATE',mimeType:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'});
}
