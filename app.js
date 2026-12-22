const $=id=>document.getElementById(id),KEY='oli-form-isian';
let entries={},fields=[],bytes=null,photo=null,armed=false;
try{entries=JSON.parse(localStorage.getItem(KEY))||{}}catch(e){}
const say=(t,id='msg')=>$(id).textContent=t;
function store(){try{localStorage.setItem(KEY,JSON.stringify(entries))}catch(e){say('Penyimpanan penuh. Unduh form sekarang.','msg2')}}
function idb(mode,fn){return new Promise((ok,no)=>{const o=indexedDB.open('oli',1);o.onupgradeneeded=()=>o.result.createObjectStore('f');o.onerror=()=>no(o.error);
  o.onsuccess=()=>{const t=o.result.transaction('f',mode),q=fn(t.objectStore('f'));t.oncomplete=()=>ok(q.result);t.onerror=()=>no(t.error)}})}
let target=null;
const RESULT=c=>!/SATUAN|STANDA|KETERANGAN|CATATAN/i.test(c);
const node=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e};
function status(){const n=fields.filter(f=>entries[f.id]).length;$('word').disabled=!n;$('hapus').hidden=!n;$('word').textContent=`Unduh form terisi (${n} kolom)`}
function setValue(f,v,extra){if(v)entries[f.id]={value:v,...extra};else delete entries[f.id];store();status()}
function control(f){
  const box=node('div');box.append(node('label','',f.column));
  if(f.goodFail){
    const g=node('div','gf');
    ['Good','Fail'].forEach(v=>{const b=node('button',entries[f.id]?.value===v?'on':'',v);b.type='button';b.setAttribute('aria-pressed',entries[f.id]?.value===v);
      b.onclick=()=>{const on=entries[f.id]?.value===v;setValue(f,on?'':v);[...g.children].forEach(c=>{const s=!on&&c===b;c.className=s?'on':'';c.setAttribute('aria-pressed',s)})};g.append(b)});
    box.append(g);return box;
  }
  const i=node('input');i.value=entries[f.id]?.value||'';i.dataset.id=f.id;i.setAttribute('aria-label',`${f.label} ${f.column}`);
  i.oninput=()=>setValue(f,i.value.trim());box.append(i);
  if(/press|temp/i.test(f.label)&&RESULT(f.column)){const c=node('button','alt','📷');c.type='button';c.setAttribute('aria-label',`Foto gauge ${f.label} ${f.column}`);c.onclick=()=>openPhoto(f);box.append(c)}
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
function openPhoto(f){
  target=f;photo=null;pts=[];img=null;$('nilai').value='';$('prev').hidden=$('ulang').hidden=true;say('');check();
  let s;try{s=JSON.parse(localStorage.getItem('skala:'+f.label))}catch(e){}
  [$('min').value,$('max').value,$('unit').value]=s||['0','10',''];
  $('judul').textContent=`${f.label} (${f.column})`;$('foto-panel').hidden=false;$('foto-panel').scrollTop=0;document.body.style.overflow='hidden';
}
function closePhoto(){$('foto-panel').hidden=true;document.body.style.overflow='';target=null}
const value=()=>$('nilai').value.trim();
const check=()=>$('simpan').disabled=!(target&&value());
$('nilai').oninput=check;$('batal').onclick=closePhoto;
function open(buf){
  return JSZip.loadAsync(buf).then(z=>z.file('word/document.xml').async('string')).then(x=>{
    const found=parseFields(new DOMParser().parseFromString(x,'application/xml'));
    if(!found.length)throw new Error('tidak ada tabel isian');
    fields=found;bytes=buf;$('isi').hidden=false;$('info').textContent=`Form siap: ${fields.length} kolom isian.`;$('muatbtn').firstChild.textContent='📄 Ganti form';render()});
}
$('form').onchange=async e=>{
  const f=e.target.files[0];e.target.value='';if(!f)return;
  try{const buf=await f.arrayBuffer(),old=bytes&&fields.map(x=>x.id+x.label).join();
    await open(buf);
    if(old&&old!==fields.map(x=>x.id+x.label).join()){entries={};store();render();say('Susunan form berubah, isian lama dihapus.','msg2')}
    await idb('readwrite',s=>s.put(buf,'form'));
  }catch(x){$('info').textContent='Form tidak bisa dibaca: '+x.message}
};
async function shrink(file){
  const url=URL.createObjectURL(file),im=new Image();im.src=url;await im.decode();
  const make=max=>{const k=Math.min(1,max/Math.max(im.width,im.height)),c=document.createElement('canvas');
    c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);return c};
  const big=make(1400),small=make(480);URL.revokeObjectURL(url);
  return{full:big.toDataURL('image/jpeg',.9),data:small.toDataURL('image/jpeg',.7),w:small.width,h:small.height};
}
const STEP=['PUSAT jarum','garis angka MINIMUM','garis angka MAKSIMUM','UJUNG jarum'],COL=['#ffb000','#00a3ff','#00c26e','#ff2d55'];
let pts=[],img=null;
const num=id=>parseFloat($(id).value.replace(',','.'));
function paint(){
  const c=$('prev'),g=c.getContext('2d');g.drawImage(img,0,0,c.width,c.height);
  const r=c.width/70;g.lineWidth=r/3;
  pts.forEach((p,i)=>{g.strokeStyle=COL[i];if(i){g.beginPath();g.moveTo(...pts[0]);g.lineTo(...p);g.stroke()}g.beginPath();g.arc(p[0],p[1],r,0,7);g.stroke()});
}
function compute(){
  if(pts.length<4){say(`Ketuk ${pts.length+1}/4: ${STEP[pts.length]}`);return}
  const ang=p=>Math.atan2(p[1]-pts[0][1],p[0]-pts[0][0])*180/Math.PI,cw=(a,b)=>((b-a)%360+360)%360;
  const a0=ang(pts[1]),sweep=cw(a0,ang(pts[2]));let t=cw(a0,ang(pts[3]));
  const lo=num('min'),hi=num('max');
  if(!(hi>lo)||sweep<1){say('Periksa skala min/maks dan titiknya.');return}
  if(t>sweep+(360-sweep)/2)t-=360;
  if(t<-5||t>sweep+5){say('Jarum di luar skala. Ulangi titik.');return}
  $('nilai').value=(lo+(hi-lo)*Math.min(Math.max(t/sweep,0),1)).toFixed(hi-lo>50?0:1);
  say('Hasil hitung: '+$('nilai').value+' '+$('unit').value+'. Cocokkan dengan gauge.');check();
}
$('kamera').onchange=$('foto').onchange=async e=>{
  const f=e.target.files[0];e.target.value='';if(!f)return;
  photo=null;img=null;pts=[];$('nilai').value='';check();
  try{photo=await shrink(f);img=new Image();img.src=photo.full;await img.decode()}catch(x){photo=null;say('Foto tidak bisa dibuka.');return}
  const c=$('prev');c.width=img.width;c.height=img.height;c.hidden=false;$('ulang').hidden=false;paint();compute();
};
$('prev').onclick=e=>{
  if(pts.length>=4)return;const c=$('prev'),r=c.getBoundingClientRect();
  pts.push([(e.clientX-r.left)*c.width/r.width,(e.clientY-r.top)*c.height/r.height]);paint();compute();
};
$('ulang').onclick=()=>{pts=[];$('nilai').value='';check();paint();compute()};
$('min').oninput=$('max').oninput=()=>{if(pts.length===4){$('nilai').value='';check();compute()}};
$('simpan').onclick=()=>{
  const f=target,u=$('unit').value;
  try{localStorage.setItem('skala:'+f.label,JSON.stringify([$('min').value,$('max').value,u]))}catch(e){}
  setValue(f,value(),photo&&{foto:photo.data,w:photo.w,h:photo.h});
  const s=fields.find(x=>x.group===f.group&&x.label===f.label&&x.column==='SATUAN');
  if(u&&s&&!entries[s.id])setValue(s,u);
  for(const x of [f,s]){const i=x&&document.querySelector(`input[data-id="${x.id}"]`);if(i)i.value=entries[x.id]?.value||''}
  closePhoto();
};
$('hapus').onclick=()=>{
  const b=$('hapus');
  if(!armed){armed=true;b.textContent='Ketuk lagi untuk menghapus semua isian';setTimeout(()=>{armed=false;b.textContent='Laporan baru (hapus isian)'},3000);return}
  entries={};armed=false;b.textContent='Laporan baru (hapus isian)';store();render();
};
$('word').onclick=async()=>{
  try{const blob=await fillDocx(bytes,entries),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='Engine Performance Test Record.docx';a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),10000);say('File Word diunduh.','msg2')}catch(x){say('Gagal membuat file: '+x.message,'msg2')}
};
idb('readonly',s=>s.get('form')).then(b=>b&&open(b)).catch(()=>{});
