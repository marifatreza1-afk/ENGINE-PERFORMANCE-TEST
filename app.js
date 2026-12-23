const $=id=>document.getElementById(id),KEY='oli-form-isian';
let entries={},fields=[],bytes=null,photos={},armed=false;
try{entries=JSON.parse(localStorage.getItem(KEY))||{}}catch(e){}
const say=(t,id='msg')=>$(id).textContent=t;
function store(){try{localStorage.setItem(KEY,JSON.stringify(entries))}catch(e){say('Penyimpanan penuh. Unduh form sekarang.','msg2')}}
function idb(mode,fn){return new Promise((ok,no)=>{const o=indexedDB.open('oli',1);o.onupgradeneeded=()=>o.result.createObjectStore('f');o.onerror=()=>no(o.error);
  o.onsuccess=()=>{const t=o.result.transaction('f',mode),q=fn(t.objectStore('f'));t.oncomplete=()=>ok(q.result);t.onerror=()=>no(t.error)}})}
let target=null;
const RESULT=c=>!/SATUAN|STANDA|KETERANGAN|CATATAN/i.test(c);
const node=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e};
function status(){const n=fields.filter(f=>entries[f.id]).length,m=fields.filter(f=>photos[f.id]).length;$('word').disabled=$('hapus').hidden=!(n||m);$('word').textContent=`Unduh form terisi (${n} kolom${m?`, ${m} foto`:''})`}
function setValue(f,v){if(v)entries[f.id]={value:v};else delete entries[f.id];store();status()}
const PRESS=['bar','kg/cm²','MPa'];
const isSatuan=f=>f.column==='SATUAN';
function kind(f){
  if(/voltage/i.test(f.label))return'V';if(/frequency/i.test(f.label))return'Hz';if(/ampere/i.test(f.label))return'A';
  if(/generator output/i.test(f.label))return'kW';if(/temp/i.test(f.group+' '+f.label))return'°C';
  if(/^RPM/i.test(f.label))return'rpm';
  return/press|p-max|p-comp/i.test(f.group+' '+f.label)?'press':'';
}
const unitFor=f=>kind(f)==='press'?'':kind(f);
function unitControl(f){
  const box=node('div'),s=node('select'),k=kind(f),now=entries[f.id]?.value||unitFor(f);
  const list=k==='press'?PRESS:k==='rpm'?['rpm','%']:[k];
  [...new Set(['',...list,now])].forEach(v=>s.add(new Option(v||'-',v)));
  s.value=now;s.dataset.id=f.id;s.setAttribute('aria-label',`${f.label} SATUAN`);
  s.onchange=()=>setValue(f,s.value);
  box.append(node('label','',f.column),s);return box;
}
function withUnits(){
  const out={...entries};
  for(const id in photos)out[id]={...out[id],...photos[id]};
  for(const s of fields){if(!isSatuan(s)||out[s.id]||!unitFor(s))continue;
    if(fields.some(x=>x.group===s.group&&x.label===s.label&&RESULT(x.column)&&entries[x.id]))out[s.id]={value:unitFor(s)}}
  return out;
}
function wantsPhoto(f){
  const g=f.group,l=f.label;if(!RESULT(f.column))return false;
  if(/SOUNDING/i.test(g))return/Z-Peller/i.test(l)&&f.column==='CM';
  return/press|temp/i.test(l)||/^RPM/i.test(l)||(/P-Max|EXHAUST|FUEL PUMP/i.test(g)&&/^Cyl/i.test(l))||
    /(SW|FW) Pump condition|Geislinger|Generator Output/i.test(l)||/CROSS JOINT|AUXILIARY ENGINE › GENERAL/i.test(g);
}
function control(f){
  if(isSatuan(f)&&kind(f))return unitControl(f);
  const box=node('div');box.append(node('label','',f.column));
  if(f.choices){
    const s=node('select');['',...f.choices].forEach(v=>s.add(new Option(v||'pilih',v)));s.value=entries[f.id]?.value||'';
    s.setAttribute('aria-label',`${f.label} ${f.column}`);s.onchange=()=>setValue(f,s.value);box.append(s);return box;
  }
  if(f.goodFail){
    const g=node('div','gf');
    ['Good','Fail'].forEach(v=>{const b=node('button',entries[f.id]?.value===v?'on':'',v);b.type='button';b.setAttribute('aria-pressed',entries[f.id]?.value===v);
      b.onclick=()=>{const on=entries[f.id]?.value===v;setValue(f,on?'':v);[...g.children].forEach(c=>{const s=!on&&c===b;c.className=s?'on':'';c.setAttribute('aria-pressed',s)})};g.append(b)});
    box.append(g);return box;
  }
  const i=node('input');i.value=entries[f.id]?.value||'';i.dataset.id=f.id;i.setAttribute('aria-label',`${f.label} ${f.column}`);
  i.oninput=()=>setValue(f,i.value.trim());box.append(i);
  if(wantsPhoto(f))box.append(photoControl(f));
  return box;
}
function render(){
  const root=$('rows'),nav=$('nav');root.replaceChildren();nav.replaceChildren();
  let section,system,key,hasil,lain,n=0;
  for(const f of fields){
    if(/^STANDA/i.test(f.column))continue;
    const [sec,sys]=f.group.split(' › ');
    if(sec!==section){section=sec;system=key=null;const h=node('h2','',sec);h.id='s'+n++;root.append(h);
      const b=node('button','alt',sec.length>18?sec.slice(0,17)+'…':sec);b.type='button';b.onclick=()=>h.scrollIntoView();nav.append(b)}
    if(sys&&sys!==system){system=sys;key=null;root.append(node('h3','',sys))}
    if(f.group+f.label!==key){key=f.group+f.label;const card=node('div','it');hasil=node('div','g');lain=node('div','g');card.append(node('b','',f.label),hasil,lain);root.append(card)}
    const c=control(f),main=RESULT(f.column);
    (main?hasil:lain).append(c);
    if(f.column==='Isi'||f.group==='Catatan'){c.firstChild.remove();(main?hasil:lain).classList.add('wide')}
  }
  status();
}
function savePhotos(){return idb('readwrite',s=>s.put(photos,'foto')).catch(()=>say('Foto gagal disimpan. Unduh form sekarang.','msg2'))}
function photoControl(f){
  const box=node('div');
  const draw=()=>{
    const p=photos[f.id],add=node('button','alt',p?'📷 Ganti':'📷');add.type='button';add.setAttribute('aria-label',`Lampirkan foto ${f.label} ${f.column}`);
    add.onclick=()=>{target={f,draw};$('judul').textContent=`Foto lampiran: ${f.label} (${f.column})`;say('');$('foto-panel').hidden=false;document.body.style.overflow='hidden'};
    box.replaceChildren(add);
    if(p){const im=new Image();im.src=p.foto;im.alt=`Foto ${f.label} ${f.column}`;
      const del=node('button','alt','Hapus foto');del.type='button';del.setAttribute('aria-label',`Hapus foto ${f.label} ${f.column}`);
      del.onclick=()=>{delete photos[f.id];savePhotos();draw();status()};box.append(im,del)}
  };
  draw();return box;
}
function closePhoto(){$('foto-panel').hidden=true;document.body.style.overflow='';target=null}
$('batal').onclick=closePhoto;
const signature=list=>list.map(x=>x.id+x.label).join();
const parseDocx=buf=>JSZip.loadAsync(buf).then(z=>z.file('word/document.xml').async('string')).then(x=>parseFields(new DOMParser().parseFromString(x,'application/xml')));
async function open(){
  const res=await fetch('form.docx');if(!res.ok)throw new Error('form.docx tidak ditemukan ('+res.status+')');
  const buf=await res.arrayBuffer();fields=await parseDocx(buf);bytes=buf;
  // isian dari form lama (dimuat manual) dihapus hanya kalau susunannya berbeda
  const old=await idb('readonly',s=>s.get('form')).catch(()=>null);
  if(old){if(signature(await parseDocx(old))!==signature(fields)){entries={};photos={};store();await savePhotos()}await idb('readwrite',s=>s.delete('form'))}
  $('info').hidden=true;$('isi').hidden=false;render();
}
async function shrink(file){
  const url=URL.createObjectURL(file),im=new Image();im.src=url;await im.decode();
  const k=Math.min(1,1000/Math.max(im.width,im.height)),c=document.createElement('canvas');
  c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(url);
  return{foto:c.toDataURL('image/jpeg',.75),w:c.width,h:c.height};
}
function saveCopy(file,f){
  const d=new Date(),n=x=>String(x).padStart(2,'0');
  const name=`${f.group.split(' › ').pop()} ${f.label} ${f.column} ${d.getFullYear()}-${n(d.getMonth()+1)}-${n(d.getDate())} ${n(d.getHours())}${n(d.getMinutes())}${n(d.getSeconds())}`.replace(/[^\p{L}\p{N} ._-]+/gu,' ').replace(/\s+/g,' ').trim();
  const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=name+(file.type==='image/png'?'.png':'.jpg');a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),10000);
}
$('kamera').onchange=$('foto').onchange=async e=>{
  const file=e.target.files[0],t=target,camera=e.target.id==='kamera';e.target.value='';if(!file||!t)return;
  say('Menyimpan foto…');
  try{photos[t.f.id]=await shrink(file)}catch(x){say('Foto tidak bisa dibuka.');return}
  await savePhotos();t.draw();status();closePhoto();if(camera)saveCopy(file,t.f);
};
$('hapus').onclick=()=>{
  const b=$('hapus');
  if(!armed){armed=true;b.textContent='Ketuk lagi untuk menghapus semua isian';setTimeout(()=>{armed=false;b.textContent='Laporan baru (hapus isian)'},3000);return}
  entries={};photos={};armed=false;b.textContent='Laporan baru (hapus isian)';store();savePhotos();render();
};
$('word').onclick=async()=>{
  try{const blob=await fillDocx(bytes,withUnits()),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='Engine Performance Test Record.docx';a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),10000);say('File Word diunduh.','msg2')}catch(x){say('Gagal membuat file: '+x.message,'msg2')}
};
idb('readonly',s=>s.get('foto')).then(p=>{photos=p||{};
  // pindahkan foto dari versi lama ke penyimpanan foto
  let moved=false;for(const id in entries){const {foto,w,h,value}=entries[id];if(foto){photos[id]={foto,w,h};entries[id]={value};moved=true}}
  if(moved)return savePhotos().then(store)}).catch(()=>{}).then(open).catch(x=>{$('info').hidden=false;$('info').textContent='Form tidak bisa dibuka: '+x.message+'. Buka sekali dengan internet.'});
