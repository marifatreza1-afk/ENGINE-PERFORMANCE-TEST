const $=id=>document.getElementById(id),KEY='oli-form-isian';
let entries={},fields=[],bytes=null,photo=null,armed=false;
try{entries=JSON.parse(localStorage.getItem(KEY))||{}}catch(e){}
const say=(t,id='msg')=>$(id).textContent=t;
function store(){try{localStorage.setItem(KEY,JSON.stringify(entries))}catch(e){say('Penyimpanan penuh. Unduh form sekarang.','msg2')}}
function idb(mode,fn){return new Promise((ok,no)=>{const o=indexedDB.open('oli',1);o.onupgradeneeded=()=>o.result.createObjectStore('f');o.onerror=()=>no(o.error);
  o.onsuccess=()=>{const t=o.result.transaction('f',mode),q=fn(t.objectStore('f'));t.oncomplete=()=>ok(q.result);t.onerror=()=>no(t.error)}})}
const current=()=>fields.find(f=>f.id===$('kolom').value);
const options=(id,list)=>$(id).replaceChildren(...list.map(([v,t])=>new Option(t,v)));
const uniq=a=>[...new Set(a)];
function fillGroups(){options('grup',uniq(fields.map(f=>f.group)).map(g=>[g,g]));fillItems()}
function fillItems(){options('item',uniq(fields.filter(f=>f.group===$('grup').value).map(f=>f.label)).map(g=>[g,g]));fillCols()}
function fillCols(){options('kolom',fields.filter(f=>f.group===$('grup').value&&f.label===$('item').value).map(f=>[f.id,f.column+(entries[f.id]?' ✓':'')]));
  const hasil=fields.find(f=>f.group===$('grup').value&&f.label===$('item').value&&!/SATUAN|STANDA|KETERANGAN|CATATAN/i.test(f.column));
  if(hasil)$('kolom').value=hasil.id;pick()}
function pick(){
  const f=current();if(!f)return;const e=entries[f.id];
  $('nilai').hidden=f.goodFail;$('gf').hidden=!f.goodFail;$('alat').hidden=f.goodFail||f.group==='Data kapal'||f.group==='Catatan';
  $('nilai').value=$('gf').value='';(f.goodFail?$('gf'):$('nilai')).value=e?e.value:'';
  photo=null;pts=[];img=null;$('prev').hidden=$('ulang').hidden=true;say('');check();
}
const value=()=>(current()&&current().goodFail?$('gf'):$('nilai')).value.trim();
const check=()=>$('simpan').disabled=!(current()&&value());
$('grup').onchange=fillItems;$('item').onchange=fillCols;$('kolom').onchange=pick;$('nilai').oninput=$('gf').onchange=check;
function draw(){
  const list=fields.filter(f=>entries[f.id]);
  $('list').replaceChildren(...list.map(f=>{
    const e=entries[f.id],d=document.createElement('div');d.className='item';
    if(e.foto){const im=new Image();im.src=e.foto;im.alt='';d.append(im)}
    const t=document.createElement('div'),b=document.createElement('b'),s=document.createElement('p');
    b.textContent=f.label+': '+e.value;s.textContent=f.group+' · '+f.column;t.append(b,s);
    const x=document.createElement('button');x.className='alt';x.textContent='Hapus';x.onclick=()=>{delete entries[f.id];store();draw()};
    d.append(t,x);return d}));
  $('n').textContent=list.length;$('word').disabled=!list.length;$('hapus').hidden=!list.length;
}
function open(buf){
  return JSZip.loadAsync(buf).then(z=>z.file('word/document.xml').async('string')).then(x=>{
    const found=parseFields(new DOMParser().parseFromString(x,'application/xml'));
    if(!found.length)throw new Error('tidak ada tabel isian');
    fields=found;bytes=buf;$('isi').hidden=false;$('info').textContent=`Form siap: ${fields.length} kolom isian.`;$('muatbtn').firstChild.textContent='📄 Ganti form';fillGroups();draw()});
}
$('form').onchange=async e=>{
  const f=e.target.files[0];e.target.value='';if(!f)return;
  try{const buf=await f.arrayBuffer(),old=bytes&&fields.map(x=>x.id+x.label).join();
    await open(buf);
    if(old&&old!==fields.map(x=>x.id+x.label).join()){entries={};store();draw();say('Susunan form berubah, isian lama dihapus.','msg2')}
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
  const f=current();
  entries[f.id]={value:value(),...(photo&&{foto:photo.data,w:photo.w,h:photo.h})};
  const u=$('unit').value,s=fields.find(x=>x.group===f.group&&x.label===f.label&&x.column==='SATUAN');
  if(photo&&u&&s&&!entries[s.id])entries[s.id]={value:u};
  store();draw();const i=$('kolom').selectedIndex;$('kolom').options[i].textContent=f.column+' ✓';
  photo=null;pts=[];$('prev').hidden=$('ulang').hidden=true;say('Tersimpan.');
};
$('hapus').onclick=()=>{
  const b=$('hapus');
  if(!armed){armed=true;b.textContent='Ketuk lagi untuk menghapus semua isian';setTimeout(()=>{armed=false;b.textContent='Laporan baru (hapus isian)'},3000);return}
  entries={};armed=false;b.textContent='Laporan baru (hapus isian)';store();fillGroups();draw();
};
$('word').onclick=async()=>{
  try{const blob=await fillDocx(bytes,entries),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='Engine Performance Test Record.docx';a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),10000);say('File Word diunduh.','msg2')}catch(x){say('Gagal membuat file: '+x.message,'msg2')}
};
draw();
idb('readonly',s=>s.get('form')).then(b=>b&&open(b)).catch(()=>{});
