/* ===== FITUR LANJUTAN: channel, thread, forum, pesan, moderasi, role, ban ===== */
const TYPE={0:['#','Teks'],5:['📢','Pengumuman'],2:['🔊','Suara'],13:['🎙','Stage'],15:['💬','Forum'],16:['🖼','Media']};
const isThread=c=>!!c&&(c.type===10||c.type===11||c.type===12);
const isForum=c=>!!c&&(c.type===15||c.type===16);
const isChat=c=>!!c&&([0,5,2,13].includes(c.type)||isThread(c));
let threads=[],extraTh={},thPoll=null,thSig='',sbSig='',idx=0,bansCache=[];
const fp={tags:new Set(),sort:'act'};
const chOf=id=>channels.find(c=>c.id===id)||threads.find(c=>c.id===id)||extraTh[id]||null;
const SLOW=[[0,'Mati'],[5,'5 detik'],[10,'10 detik'],[15,'15 detik'],[30,'30 detik'],[60,'1 menit'],[120,'2 menit'],[300,'5 menit'],[600,'10 menit'],[900,'15 menit'],[1800,'30 menit'],[3600,'1 jam'],[7200,'2 jam'],[21600,'6 jam']];
const ARCH=[[60,'1 jam'],[1440,'24 jam'],[4320,'3 hari'],[10080,'1 minggu']];
const EMO=['👍','👎','❤️','😂','😮','😢','😡','🎉','🔥','👀','✅','❌','🙏','💯','🤔','👏','😍','🥳','😎','🤝','⭐','💀','😅','🫡'];
const PERMS=[['Administrator',3],['Lihat channel',10],['Kelola channel',4],['Kelola role',28],['Kelola server',5],['Buat undangan',0],['Ganti nickname',26],['Kelola nickname',27],['Kick member',1],['Ban member',2],['Timeout member',40],['Kirim pesan',11],['Kirim pesan di thread',38],['Buat thread publik',35],['Buat thread privat',36],['Kelola thread',34],['Sematkan link (embed)',14],['Lampirkan file',15],['Tambah reaksi',6],['Mention @everyone',17],['Kelola pesan',13],['Baca riwayat pesan',16],['Kelola webhook',29],['Lihat audit log',7],['Hubungkan (suara)',20],['Bicara (suara)',21]];
const chName=v=>Array.from(v.trim().toLowerCase().replace(/\s+/g,'-')).slice(0,100).join('');
const SYM=['〔','〕','『','』','┃','｜','・','🔔','📢','📣','💬','📌','📜','🎮','🎫','🎉','⭐','🔊','🛡','📁'];
function symBar(inp){
  const w=el('div','sym');
  SYM.forEach(x=>{const b=el('button','',x);b.type='button';b.title='Sisipkan '+x;b.onclick=()=>{const a=inp.selectionStart==null?inp.value.length:inp.selectionStart,z=inp.selectionEnd==null?a:inp.selectionEnd;inp.value=inp.value.slice(0,a)+x+inp.value.slice(z);const p=a+x.length;inp.focus();try{inp.setSelectionRange(p,p)}catch(e){}};w.appendChild(b)});
  return w;
}

/* ----- helper API & UI ----- */
async function call(method,path,body,reason){
  const h={};if(body!==undefined)Object.assign(h,JH);if(reason)h['X-Audit-Log-Reason']=encodeURIComponent(reason);
  const r=await api(path,{method,headers:h,body:body!==undefined?JSON.stringify(body):undefined});
  if(!r.ok)throw new Error(await errMsg(r));
  const t=await r.text();try{return t?JSON.parse(t):{}}catch(e){return {}}
}
const mkField=(label,node,hint)=>{const w=el('div');w.append(el('label','lb',label),node);if(hint)w.appendChild(el('div','hint',hint));return w};
const mkInput=(type,val,ph,max)=>{const i=el('input','fld');i.type=type;if(val!=null)i.value=val;if(ph)i.placeholder=ph;if(max)i.maxLength=max;return i};
const mkArea=(val,ph,max,rows)=>{const t=el('textarea','fld');t.value=val||'';if(ph)t.placeholder=ph;if(max)t.maxLength=max;t.rows=rows||3;return t};
const mkSelect=(opts,val)=>{const s=el('select','fld');opts.forEach(([v,t])=>s.add(new Option(t,v)));if(val!=null)s.value=String(val);return s};
const mkCheck=(label,val)=>{const l=el('label','ck');const c=el('input');c.type='checkbox';c.checked=!!val;l.append(c,el('span','',label));l.cb=c;return l};
function modal(title,build,actions,opt){
  closeModal();
  const ov=el('div','mdov');ov.id='md';
  const box=el('div','mdbox'+(opt&&opt.wide?' wide':''));
  const hd=el('div','mdh');hd.append(el('b','',title));const x=el('button','pclose','✕');x.onclick=closeModal;hd.appendChild(x);
  const bd=el('div','mdb');build(bd);
  const ft=el('div','mdf');
  (actions||[]).forEach(a=>{
    const b=el('button','btn '+(a.cls||'')+(a.left?' l':''),a.label);
    b.onclick=async()=>{b.disabled=true;b.classList.add('load');let keep;try{keep=await a.fn(b)}catch(e){toast(e.message,true);keep=false}b.disabled=false;b.classList.remove('load');if(keep!==false)closeModal()};
    ft.appendChild(b);
  });
  box.append(hd,bd,ft);ov.appendChild(box);
  ov.onmousedown=e=>{if(e.target===ov)closeModal()};
  document.body.appendChild(ov);
  const f=bd.querySelector('input,textarea');if(f&&f.type!=='color'&&f.type!=='checkbox')setTimeout(()=>f.focus(),50);
  return bd;
}
const closeModal=()=>{const m=$('md');if(m)m.remove()};
const closeEmo=()=>{const e=$('emo');if(e)e.remove()};
function emojiPick(anchor,cb){
  closeEmo();const p=el('div','emo');p.id='emo';
  EMO.forEach(x=>{const b=el('button','',x);b.onclick=()=>{closeEmo();cb(x)};p.appendChild(b)});
  document.body.appendChild(p);
  const r=anchor.getBoundingClientRect(),w=p.offsetWidth,h=p.offsetHeight;
  p.style.left=Math.max(8,Math.min(innerWidth-w-8,r.right-w))+'px';
  p.style.top=(r.top-h-6<8?r.bottom+6:r.top-h-6)+'px';
  setTimeout(()=>document.addEventListener('click',closeEmo,{once:true}),0);
}

/* ----- sidebar & navigasi ----- */
const vcLike=c=>(c.type===2||c.type===13)?1:0;
const byPos=(a,b)=>vcLike(a)-vcLike(b)||a.position-b.position;
function chItem(c,nested){
  const on=(view==='chat'||view==='forum')&&chId===c.id;
  const d=el('div','item'+(on?' on':'')+(nested?' th':''));d.style.animationDelay=(idx++*14)+'ms';
  d.append(el('span','h',nested?'↳':TYPE[c.type]?TYPE[c.type][0]:'#'),el('span','nmx',c.name));
  const b=el('button','cb','⚙');b.title='Pengaturan';b.onclick=e=>{e.stopPropagation();editChannel(c)};d.appendChild(b);
  d.onclick=()=>openChannel(c.id);return d;
}
const navItem=(ic,label,v)=>{const d=el('div','item'+(view===v?' on':''));d.style.animationDelay=(idx++*14)+'ms';d.append(el('span','h',ic),el('span','nmx',label));d.onclick=()=>{view=v;if(v==='prof')fillProfile();if(v==='roles')renderRoles();if(v==='bans')loadBans();show();closeNav()};return d};
const actItem=(ic,label,fn)=>{const d=el('div','item');d.style.animationDelay=(idx++*14)+'ms';d.append(el('span','h',ic),el('span','nmx',label));d.onclick=fn;return d};
function renderSide(){
  idx=0;const box=$('chlist'),st=box.scrollTop;box.innerHTML='';
  const head=(title,key,cat)=>{
    const c=el('div','cat'),t=el('span','ct',(collapsed.has(key)?'▸ ':'▾ ')+title);
    t.onclick=()=>{collapsed.has(key)?collapsed.delete(key):collapsed.add(key);renderSide()};c.appendChild(t);
    if(cat!==undefined){
      if(cat){const e=el('button','cb','⚙');e.title='Pengaturan kategori';e.onclick=ev=>{ev.stopPropagation();editChannel(cat)};c.appendChild(e)}
      const p=el('button','cb','＋');p.title='Buat channel';p.onclick=ev=>{ev.stopPropagation();createChannel(cat?cat.id:null)};c.appendChild(p);
    }
    box.appendChild(c);
  };
  const add=(title,key,items,cat)=>{head(title,key,cat);if(!collapsed.has(key))items.forEach(i=>box.appendChild(i))};
  add('Admin','_adm',[navItem('⚙','Profil Bot','prof'),navItem('🛡','Role','roles'),navItem('🔨','Ban','bans'),navItem('⛔','Kick Massal','kick'),actItem('＋','Buat Channel',()=>createChannel(null)),actItem('📁','Buat Kategori',()=>createChannel(null,4))]);
  const open=chOf(chId);
  const group=list=>list.slice().sort(byPos).flatMap(c=>{
    const out=[chItem(c)];
    if(!isForum(c)){
      const th=threads.filter(t=>t.parent_id===c.id);
      if(isThread(open)&&open.parent_id===c.id&&!th.some(t=>t.id===open.id))th.push(open);
      th.forEach(t=>out.push(chItem(t,true)));
    }
    return out;
  });
  const un=channels.filter(c=>!c.parent_id||!cats.some(k=>k.id===c.parent_id));
  if(un.length||!cats.length)add('Channel','_un',group(un),null);
  cats.forEach(k=>add(k.name,k.id,group(channels.filter(c=>c.parent_id===k.id)),k));
  box.scrollTop=st;
}
function show(){
  ['chat','forum','kick','prof','roles','bans'].forEach(v=>$('v-'+v).hidden=view!==v);
  const c=chOf(chId),chv=view==='chat'||view==='forum';
  let ic='#',tt='';
  if(chv){ic=c?(isThread(c)?'🧵':(TYPE[c.type]||['#'])[0]):'#';tt=c?(isThread(c)?((chOf(c.parent_id)||{}).name||'')+' › '+c.name:c.name):'-'}
  else{const m={kick:['⛔','Kick Massal'],prof:['⚙','Profil Bot'],roles:['🛡','Role'],bans:['🔨','Ban']}[view];ic=m[0];tt=m[1]}
  $('tic').textContent=ic;$('ttl').textContent=tt;
  $('tb-back').hidden=!(view==='chat'&&isThread(c));
  $('tb-th').hidden=!(view==='chat'&&c&&(c.type===0||c.type===5));
  $('tb-pin').hidden=view!=='chat';
  $('tb-inv').hidden=!chv;$('tb-edit').hidden=!chv;
  $('msg').placeholder=c&&isChat(c)?'Kirim pesan ke '+(isThread(c)?'':'#')+c.name:'Tidak ada channel';
  renderSide();
}
function openChannel(id){
  const c=chOf(id);if(!c)return;
  chId=id;sig='';seen=null;replyTo=null;$('rbar').hidden=true;
  if(isForum(c)){view='forum';fp.tags.clear();show();closeNav();renderForum();return}
  view='chat';show();closeNav();skeleton();loadMsgs();
}

/* ----- thread aktif ----- */
async function loadThreads(force,silent){
  try{
    const r=await api(`/guilds/${G}/threads/active`);if(!r.ok)return;
    const j=await r.json();
    const list=(j.threads||[]).slice().sort((a,b)=>BigInt(b.last_message_id||b.id)>BigInt(a.last_message_id||a.id)?1:-1);
    const s1=list.map(t=>t.id+t.name+t.parent_id).join(',');
    const s2=list.map(t=>t.id+t.name+(t.message_count||0)+((t.thread_metadata||{}).locked?'L':'')+(t.applied_tags||[]).join('')).join(',');
    const c1=s1!==sbSig,c2=s2!==thSig;sbSig=s1;thSig=s2;threads=list;
    if(silent)return;
    if(c1||force)renderSide();
    if((c2||force)&&view==='forum')renderForum();
  }catch(e){}
}
async function reloadChannels(){
  const chs=await call('GET',`/guilds/${G}/channels`);
  cats=chs.filter(c=>c.type===4).sort((a,b)=>a.position-b.position);
  channels=chs.filter(c=>c.type!==4&&TYPE[c.type]).sort((a,b)=>a.position-b.position);
  await loadThreads(true,true);renderSide();
}
async function afterChange(){await reloadChannels();show();if(view==='forum')renderForum();else{sig='';loadMsgs()}}

/* ----- buat channel ----- */
function createChannel(parent,forceType){
  let ty,nm,pr,tp,sm,nsfw,wP,wT,wS;
  modal('Buat Channel',b=>{
    ty=mkSelect([[0,'# Teks'],[5,'📢 Pengumuman'],[2,'🔊 Suara'],[13,'🎙 Stage'],[15,'💬 Forum'],[16,'🖼 Media'],[4,'📁 Kategori']],forceType||0);
    nm=mkInput('text','','〔🔔〕nama-channel',100);
    pr=mkSelect([['','(Tanpa kategori)'],...cats.map(k=>[k.id,k.name])],parent||'');
    tp=mkInput('text','','Topik / deskripsi (opsional)',1024);
    sm=mkSelect(SLOW,0);nsfw=mkCheck('Batasan usia (NSFW)',false);
    wP=mkField('Kategori',pr);wT=mkField('Topik / panduan',tp);wS=mkField('Slowmode',sm);
    const wN=mkField('Nama',nm,'Emoji dan simbol didukung. Spasi otomatis jadi “-” untuk channel teks.');wN.appendChild(symBar(nm));
    b.append(mkField('Tipe channel',ty),wN,wP,wT,wS,nsfw);
    const upd=()=>{const t=+ty.value,txt=[0,5,15,16].includes(t);wP.style.display=t===4?'none':'';wT.style.display=wS.style.display=nsfw.style.display=txt?'':'none'};
    ty.onchange=upd;upd();
  },[{label:'Batal',cls:'sec',fn:()=>{}},{label:'Buat Channel',fn:async()=>{
    const t=+ty.value;let name=nm.value.trim();if(!name)throw new Error('Nama wajib diisi');
    if(t!==4&&t!==2&&t!==13){name=chName(name);if(!name)throw new Error('Nama tidak valid')}
    const body={name,type:t};
    if(t!==4&&pr.value)body.parent_id=pr.value;
    if([0,5,15,16].includes(t)){if(tp.value)body.topic=tp.value;body.nsfw=nsfw.cb.checked;if(+sm.value)body.rate_limit_per_user=+sm.value}
    const c=await call('POST',`/guilds/${G}/channels`,body,'Via Bot Panel');
    await reloadChannels();toast('Dibuat: '+c.name);
    if(t!==4)openChannel(c.id);
  }}]);
}

/* ----- edit channel / thread / kategori ----- */
function editChannel(c){
  if(!c)return;
  const th=isThread(c),cat=c.type===4,fm=isForum(c),txt=[0,5,15,16].includes(c.type);
  const F={},rows=[];let tagSel=new Set(c.applied_tags||[]);
  modal((th?'Pengaturan Thread':cat?'Pengaturan Kategori':'Pengaturan Channel')+' — '+c.name,b=>{
    F.name=mkInput('text',c.name,'',100);{const wN=mkField('Nama',F.name);wN.appendChild(symBar(F.name));b.appendChild(wN)}
    if(txt){F.topic=mkInput('text',c.topic||'','',1024);b.appendChild(mkField(fm?'Panduan postingan':'Topik',F.topic))}
    if(!th&&!cat){F.parent=mkSelect([['','(Tanpa kategori)'],...cats.map(k=>[k.id,k.name])],c.parent_id||'');b.appendChild(mkField('Kategori',F.parent))}
    if(txt||th){F.slow=mkSelect(SLOW,c.rate_limit_per_user||0);b.appendChild(mkField('Slowmode',F.slow))}
    if(txt||th){F.arch=mkSelect(ARCH,th?((c.thread_metadata||{}).auto_archive_duration||1440):(c.default_auto_archive_duration||1440));b.appendChild(mkField(th?'Arsip otomatis':'Arsip otomatis thread (default)',F.arch))}
    if(!th&&!cat){F.nsfw=mkCheck('Batasan usia (NSFW)',c.nsfw);b.appendChild(F.nsfw)}
    if(c.type===2||c.type===13){F.ul=mkInput('number',c.user_limit||0);F.ul.min=0;F.ul.max=99;b.appendChild(mkField('Batas pengguna (0 = tanpa batas)',F.ul))}
    if(!th&&!cat){F.pos=mkInput('number',c.position);b.appendChild(mkField('Urutan (position)',F.pos,'Angka lebih kecil tampil lebih atas.'))}
    if(th){
      const m=c.thread_metadata||{};F.archived=mkCheck('Diarsipkan',m.archived);F.locked=mkCheck('Dikunci (hanya moderator yang bisa membalas)',m.locked);b.append(F.archived,F.locked);
      const par=chOf(c.parent_id);
      if(par&&isForum(par)&&(par.available_tags||[]).length){
        const w=el('div','tgs');
        par.available_tags.forEach(t=>{const bt=el('button','tg'+(tagSel.has(t.id)?' on':''),(t.emoji_name&&!t.emoji_id?t.emoji_name+' ':'')+t.name);bt.onclick=()=>{tagSel.has(t.id)?tagSel.delete(t.id):tagSel.add(t.id);bt.classList.toggle('on')};w.appendChild(bt)});
        b.appendChild(mkField('Tag postingan',w));F.tags=true;
      }
    }
    if(fm){
      F.lay=mkSelect([[0,'Belum diatur'],[1,'Tampilan daftar'],[2,'Tampilan galeri']],c.default_forum_layout||0);
      F.srt=mkSelect([['','Aktivitas terbaru'],[1,'Tanggal dibuat']],c.default_sort_order==null?'':c.default_sort_order);
      b.append(mkField('Tampilan default',F.lay),mkField('Urutan default',F.srt));
      const tb=el('div');
      const addRow=t=>{
        const r=el('div','tgr'),n=mkInput('text',t?t.name:'','Nama tag',20),e=mkInput('text',t&&t.emoji_name&&!t.emoji_id?t.emoji_name:'','😀',8);e.style.width='64px';
        const mk=mkCheck('Mod saja',t&&t.moderated),x=el('button','btn sec','✕'),row={t,n,e,mk};
        x.onclick=()=>{r.remove();rows.splice(rows.indexOf(row),1)};r.append(n,e,mk,x);tb.appendChild(r);rows.push(row);
      };
      (c.available_tags||[]).forEach(addRow);
      const ab=el('button','btn sec','＋ Tambah tag');ab.onclick=()=>{if(rows.length<20)addRow(null)};
      b.append(el('label','lb','Tag forum'),tb,ab);F.tagRows=true;
    }
    if(isChat(c)&&!fm){
      const w=el('div','purge');w.append(el('label','lb','Bersihkan pesan'));
      const r=el('div','row');const n=mkInput('number',50);n.min=2;n.max=100;n.style.maxWidth='110px';
      const bt=el('button','btn danger','Hapus pesan terakhir');
      bt.onclick=async()=>{
        const k=Math.max(2,Math.min(100,+n.value||0));
        if(!confirm(`Hapus ${k} pesan terakhir di "${c.name}"? (hanya pesan < 14 hari)`))return;
        bt.disabled=true;try{const d=await purge(c,k);toast(d+' pesan dihapus')}catch(e){toast(e.message,true)}bt.disabled=false;
      };
      r.append(n,bt);w.append(r,el('div','hint','Penghapusan massal hanya untuk pesan yang berumur kurang dari 14 hari.'));b.appendChild(w);
    }
  },[
    {label:'Hapus',cls:'danger',left:true,fn:async()=>{
      if(!confirm(`Hapus "${c.name}" secara permanen? Tidak bisa dibatalkan.`))return false;
      await call('DELETE',`/channels/${c.id}`,undefined,'Via Bot Panel');
      delete extraTh[c.id];await reloadChannels();
      if(chId===c.id){const f=(th&&chOf(c.parent_id))||channels.find(x=>x.type===0||x.type===5)||channels[0];if(f)openChannel(f.id);else{chId=null;show()}}else show();
      toast('Dihapus: '+c.name);
    }},
    {label:'Batal',cls:'sec',fn:()=>{}},
    {label:'Simpan',fn:async()=>{
      let name=F.name.value.trim();if(!name)throw new Error('Nama wajib diisi');
      if(!th&&!cat&&c.type!==2&&c.type!==13){name=chName(name);if(!name)throw new Error('Nama tidak valid')}
      const body={name};
      if(F.topic)body.topic=F.topic.value;
      if(F.parent)body.parent_id=F.parent.value||null;
      if(F.slow)body.rate_limit_per_user=+F.slow.value;
      if(F.arch){if(th)body.auto_archive_duration=+F.arch.value;else body.default_auto_archive_duration=+F.arch.value}
      if(F.nsfw)body.nsfw=F.nsfw.cb.checked;
      if(F.ul)body.user_limit=Math.max(0,Math.min(99,+F.ul.value||0));
      if(F.pos&&F.pos.value!=='')body.position=+F.pos.value;
      if(F.lay){body.default_forum_layout=+F.lay.value;body.default_sort_order=F.srt.value===''?null:+F.srt.value}
      if(F.tagRows)body.available_tags=rows.filter(r=>r.n.value.trim()).map(r=>{
        const o={name:r.n.value.trim(),moderated:r.mk.cb.checked},em=r.e.value.trim();
        if(r.t)o.id=r.t.id;
        if(em){o.emoji_name=em;o.emoji_id=null}else if(r.t&&r.t.emoji_id){o.emoji_id=r.t.emoji_id}else{o.emoji_name=null;o.emoji_id=null}
        return o;
      });
      if(th){body.archived=F.archived.cb.checked;body.locked=F.locked.cb.checked;if(F.tags)body.applied_tags=[...tagSel]}
      const res=await call('PATCH',`/channels/${c.id}`,body,'Via Bot Panel');
      if(th)extraTh[c.id]=res;
      toast('Pengaturan disimpan');await afterChange();
    }}
  ],{wide:true});
}
async function purge(c,n){
  const msgs=await call('GET',`/channels/${c.id}/messages?limit=${n}`);
  const lim=Date.now()-13.5*864e5,ids=msgs.filter(m=>new Date(m.timestamp).getTime()>lim).map(m=>m.id);
  if(ids.length>=2)await call('POST',`/channels/${c.id}/messages/bulk-delete`,{messages:ids},'Bersihkan via panel');
  else if(ids.length===1)await call('DELETE',`/channels/${c.id}/messages/${ids[0]}`);
  else throw new Error('Tidak ada pesan < 14 hari untuk dihapus');
  sig='';loadMsgs();return ids.length;
}

/* ----- thread ----- */
function openThreads(){
  const c=chOf(chId);if(!c)return;let box;
  modal('Thread di #'+c.name,b=>{
    const top=el('div','row');const nb=el('button','btn','＋ Thread baru');nb.onclick=()=>{closeModal();createThread(null)};
    const ab=el('button','btn sec','Muat arsip');top.append(nb,ab);b.appendChild(top);
    box=el('div','klist');box.style.maxHeight='320px';b.appendChild(box);
    const paint=()=>{
      box.innerHTML='';
      const all=threads.filter(t=>t.parent_id===c.id);
      Object.values(extraTh).forEach(t=>{if(t.parent_id===c.id&&!all.some(x=>x.id===t.id))all.push(t)});
      if(!all.length)box.appendChild(el('div','hint','Belum ada thread di channel ini.')).style.padding='12px';
      all.forEach(t=>{
        const r=el('div','k');r.append(el('span','',t.type===12?'🔒':'🧵'),el('div','n',t.name),el('div','s',((t.thread_metadata||{}).archived?'diarsipkan • ':'')+(t.message_count||0)+' pesan'));
        r.onclick=()=>{closeModal();openChannel(t.id)};box.appendChild(r);
      });
    };
    ab.onclick=async()=>{try{const j=await call('GET',`/channels/${c.id}/threads/archived/public?limit=50`);(j.threads||[]).forEach(t=>extraTh[t.id]=t);toast((j.threads||[]).length+' thread arsip dimuat');paint()}catch(e){toast(e.message,true)}};
    paint();
  },[{label:'Tutup',cls:'sec',fn:()=>{}}],{wide:true});
}
function createThread(fromMsg){
  const c=chOf(chId);if(!c)return;let nm,ar,ty,first;
  modal(fromMsg?'Buat Thread dari Pesan':'Thread Baru',b=>{
    nm=mkInput('text',fromMsg?(fromMsg.content||'thread').replace(/\s+/g,' ').slice(0,60):'','Nama thread',100);
    ar=mkSelect(ARCH,1440);b.append(mkField('Nama thread',nm),mkField('Arsip otomatis',ar));
    if(!fromMsg){
      ty=mkSelect(c.type===5?[[10,'Thread pengumuman']]:[[11,'Publik'],[12,'Privat']],c.type===5?10:11);
      first=mkArea('','Pesan pertama (opsional)',2000,3);
      b.append(mkField('Jenis',ty),mkField('Pesan pertama',first));
    }
  },[{label:'Batal',cls:'sec',fn:()=>{}},{label:'Buat Thread',fn:async()=>{
    const name=nm.value.trim();if(!name)throw new Error('Nama wajib diisi');
    let t;
    if(fromMsg)t=await call('POST',`/channels/${c.id}/messages/${fromMsg.id}/threads`,{name,auto_archive_duration:+ar.value},'Via Bot Panel');
    else{
      t=await call('POST',`/channels/${c.id}/threads`,{name,auto_archive_duration:+ar.value,type:+ty.value,invitable:true},'Via Bot Panel');
      if(first.value.trim())await call('POST',`/channels/${t.id}/messages`,{content:first.value.trim()});
    }
    extraTh[t.id]=t;await loadThreads(true);toast('Thread dibuat: '+t.name);openChannel(t.id);
  }}]);
}

/* ----- forum ----- */
function postsOf(c){
  const a=threads.filter(t=>t.parent_id===c.id);
  Object.values(extraTh).forEach(t=>{if(t.parent_id===c.id&&!a.some(x=>x.id===t.id))a.push(t)});
  return a;
}
const tagLabel=t=>(t.emoji_name&&!t.emoji_id?t.emoji_name+' ':'')+t.name;
function renderForum(){
  const c=chOf(chId),box=$('v-forum');if(!c||!isForum(c))return;
  const st=box.scrollTop;box.innerHTML='';
  const hd=el('div','fh'),t=el('div');
  t.append(el('h2','',TYPE[c.type][0]+' '+c.name),el('div','hint',c.topic||'Belum ada panduan postingan.'));t.style.minWidth='0';
  const bt=el('button','btn','＋ Postingan baru');bt.onclick=()=>createPost(c);
  const ba=el('button','btn sec','Muat arsip');ba.onclick=async()=>{try{const j=await call('GET',`/channels/${c.id}/threads/archived/public?limit=50`);(j.threads||[]).forEach(x=>extraTh[x.id]=x);toast((j.threads||[]).length+' postingan arsip dimuat');renderForum()}catch(e){toast(e.message,true)}};
  const bs=mkSelect([['act','Aktivitas terbaru'],['new','Terbaru dibuat']],fp.sort);bs.style.width='auto';bs.onchange=()=>{fp.sort=bs.value;renderForum()};
  const acts=el('div','fa');acts.append(bs,ba,bt);hd.append(t,acts);box.appendChild(hd);
  const tags=c.available_tags||[];
  if(tags.length){
    const w=el('div','tgs');
    tags.forEach(x=>{const b=el('button','tg'+(fp.tags.has(x.id)?' on':''),tagLabel(x));b.onclick=()=>{fp.tags.has(x.id)?fp.tags.delete(x.id):fp.tags.add(x.id);renderForum()};w.appendChild(b)});
    box.appendChild(w);
  }
  let list=postsOf(c);
  if(fp.tags.size)list=list.filter(p=>(p.applied_tags||[]).some(i=>fp.tags.has(i)));
  list.sort((a,b)=>{const k=fp.sort==='new'?(p=>p.id):(p=>p.last_message_id||p.id);return BigInt(k(b))>BigInt(k(a))?1:-1});
  const g=el('div','fgrid');
  if(!list.length)g.appendChild(el('div','hint','Belum ada postingan. Klik “Postingan baru” untuk membuat.'));
  list.forEach((p,i)=>{
    const cd=el('div','fc');cd.style.animationDelay=(i*30)+'ms';
    const ttl=el('div','ft',p.name);
    const tg=el('div','tgs');(p.applied_tags||[]).forEach(id=>{const x=tags.find(z=>z.id===id);if(x)tg.appendChild(el('span','tg on',tagLabel(x)))});
    const o=mmap[p.owner_id],md=p.thread_metadata||{};
    const meta=el('div','fm');meta.append(el('span','',(o?dn(o):'Seseorang')),el('span','',(p.message_count||0)+' balasan'),el('span','',fmt(snow(p.last_message_id||p.id))));
    cd.append(ttl,tg,meta);
    if(md.archived||md.locked){const s=el('div','hint',(md.archived?'📦 Diarsipkan ':'')+(md.locked?'🔒 Dikunci':''));cd.appendChild(s)}
    const e=el('button','cb','⚙');e.title='Pengaturan postingan';e.onclick=ev=>{ev.stopPropagation();editChannel(p)};cd.appendChild(e);
    cd.onclick=()=>openChannel(p.id);g.appendChild(cd);
  });
  box.appendChild(g);box.scrollTop=st;
}
function createPost(c){
  let nm,ct,ar;const sel=new Set();
  modal('Postingan Baru di '+c.name,b=>{
    nm=mkInput('text','','Judul postingan',100);ct=mkArea('','Isi postingan…',2000,5);ar=mkSelect(ARCH,1440);
    b.append(mkField('Judul',nm),mkField('Isi pesan pertama',ct));
    const tags=c.available_tags||[];
    if(tags.length){const w=el('div','tgs');tags.forEach(x=>{const bt=el('button','tg',tagLabel(x));bt.onclick=()=>{sel.has(x.id)?sel.delete(x.id):sel.add(x.id);bt.classList.toggle('on')};w.appendChild(bt)});b.appendChild(mkField('Tag',w))}
    b.appendChild(mkField('Arsip otomatis',ar));
  },[{label:'Batal',cls:'sec',fn:()=>{}},{label:'Posting',fn:async()=>{
    const name=nm.value.trim(),content=ct.value.trim();
    if(!name)throw new Error('Judul wajib diisi');if(!content)throw new Error('Isi pesan wajib diisi');
    const body={name,auto_archive_duration:+ar.value,message:{content}};if(sel.size)body.applied_tags=[...sel];
    const t=await call('POST',`/channels/${c.id}/threads`,body,'Via Bot Panel');
    extraTh[t.id]=t;await loadThreads(true);toast('Postingan dibuat');openChannel(t.id);
  }}],{wide:true});
}

/* ----- undangan ----- */
function createInvite(){
  let c=chOf(chId);if(!c)return;if(isThread(c))c=chOf(c.parent_id)||c;
  let ma,mu,out;
  modal('Buat Undangan — '+c.name,b=>{
    ma=mkSelect([[1800,'30 menit'],[3600,'1 jam'],[21600,'6 jam'],[43200,'12 jam'],[86400,'1 hari'],[604800,'7 hari'],[0,'Tidak pernah']],86400);
    mu=mkSelect([[0,'Tanpa batas'],[1,'1 kali'],[5,'5 kali'],[10,'10 kali'],[25,'25 kali'],[50,'50 kali'],[100,'100 kali']],0);
    out=el('input','fld');out.readOnly=true;out.placeholder='Link akan muncul di sini';
    b.append(mkField('Kedaluwarsa',ma),mkField('Maksimal penggunaan',mu),mkField('Link undangan',out));
  },[{label:'Tutup',cls:'sec',fn:()=>{}},{label:'Buat link',fn:async()=>{
    const j=await call('POST',`/channels/${c.id}/invites`,{max_age:+ma.value,max_uses:+mu.value,unique:true},'Via Bot Panel');
    const url='https://discord.gg/'+j.code;out.value=url;out.select();
    try{await navigator.clipboard.writeText(url);toast('Link disalin: '+url)}catch(e){toast('Link dibuat: '+url)}
    return false;
  }}]);
}

/* ----- pin ----- */
async function pinOp(m,pin){
  const cid=chId,mt=pin?'PUT':'DELETE';
  try{await call(mt,`/channels/${cid}/messages/pins/${m.id}`,undefined,'Via Bot Panel')}
  catch(e){await call(mt,`/channels/${cid}/pins/${m.id}`,undefined,'Via Bot Panel')}
  sig='';loadMsgs();toast(pin?'Pesan di-pin':'Pin dilepas');
}
async function openPins(){
  const c=chOf(chId);if(!c)return;let list=[];
  try{
    try{const j=await call('GET',`/channels/${c.id}/messages/pins?limit=50`);list=(j.items||[]).map(i=>i.message||i)}
    catch(e){list=await call('GET',`/channels/${c.id}/pins`)}
  }catch(e){toast('Gagal memuat pin: '+e.message,true);return}
  modal('Pesan di-pin ('+list.length+')',b=>{
    if(!list.length)b.appendChild(el('div','hint','Belum ada pesan yang di-pin.'));
    list.forEach(m=>{
      const r=el('div','pnr'),i=el('img');i.src=avatar(m.author,32);
      const d=el('div');d.append(el('b','',dnU(m.author)+'  '),el('small','',fmt(m.timestamp)));
      const t=el('div','tx');t.appendChild(rich(m.content||'[lampiran/embed]'));d.appendChild(t);
      const x=el('button','btn sec','Lepas pin');x.onclick=async()=>{try{await pinOp(m,false);closeModal();openPins()}catch(e){toast(e.message,true)}};
      r.append(i,d,x);b.appendChild(r);
    });
  },[{label:'Tutup',cls:'sec',fn:()=>{}}],{wide:true});
}

/* ----- aksi pesan ----- */
function editMsg(m){
  let ta;
  modal('Edit Pesan',b=>{ta=mkArea(m.content,'',2000,6);b.appendChild(ta)},[{label:'Batal',cls:'sec',fn:()=>{}},{label:'Simpan',fn:async()=>{
    const v=ta.value;if(!v.trim())throw new Error('Isi tidak boleh kosong');
    await call('PATCH',`/channels/${chId}/messages/${m.id}`,{content:v});sig='';loadMsgs();toast('Pesan diedit');
  }}]);
}
async function delMsg(m){
  if(!confirm('Hapus pesan ini?'))return;
  try{await call('DELETE',`/channels/${chId}/messages/${m.id}`,undefined,'Via Bot Panel');sig='';loadMsgs();toast('Pesan dihapus')}catch(e){toast(e.message,true)}
}
async function react(m,e,mine){
  const key=typeof e==='string'?e:(e.id?`${e.name}:${e.id}`:e.name);
  try{await call(mine?'DELETE':'PUT',`/channels/${chId}/messages/${m.id}/reactions/${encodeURIComponent(key)}/@me`);sig='';loadMsgs()}
  catch(x){toast('Reaksi gagal: '+x.message,true)}
}
function composeEmbed(){
  const c=chOf(chId);if(!c||!isChat(c))return;const F={};
  modal('Kirim Embed ke '+c.name,b=>{
    F.content=mkArea('','Teks biasa di atas embed (opsional)',2000,2);
    F.title=mkInput('text','','Judul',256);F.desc=mkArea('','Deskripsi',4000,4);
    F.color=mkInput('color','#5865f2');F.color.style.cssText='height:40px;padding:2px';
    F.url=mkInput('text','','https://… (link pada judul, opsional)');
    F.img=mkInput('text','','URL gambar besar (opsional)');F.th=mkInput('text','','URL thumbnail (opsional)');
    F.au=mkInput('text','','Nama author (opsional)',256);F.ft=mkInput('text','','Teks footer (opsional)',2048);
    b.append(mkField('Pesan',F.content),mkField('Judul',F.title),mkField('Deskripsi',F.desc),mkField('Warna',F.color),mkField('Link judul',F.url),mkField('Gambar',F.img),mkField('Thumbnail',F.th),mkField('Author',F.au),mkField('Footer',F.ft));
  },[{label:'Batal',cls:'sec',fn:()=>{}},{label:'Kirim',fn:async()=>{
    if(!F.title.value.trim()&&!F.desc.value.trim())throw new Error('Isi judul atau deskripsi');
    const e={color:parseInt(F.color.value.slice(1),16)};
    if(F.title.value.trim())e.title=F.title.value.trim();if(F.desc.value.trim())e.description=F.desc.value.trim();
    if(F.url.value.trim())e.url=F.url.value.trim();if(F.img.value.trim())e.image={url:F.img.value.trim()};if(F.th.value.trim())e.thumbnail={url:F.th.value.trim()};
    if(F.au.value.trim())e.author={name:F.au.value.trim()};if(F.ft.value.trim())e.footer={text:F.ft.value.trim()};
    const body={embeds:[e]};if(F.content.value.trim())body.content=F.content.value.trim();
    if(replyTo)body.message_reference={message_id:replyTo.id,fail_if_not_exists:false};
    await call('POST',`/channels/${chId}/messages`,body);replyTo=null;$('rbar').hidden=true;sig='';await loadMsgs();$('msgs').scrollTop=$('msgs').scrollHeight;
  }}],{wide:true});
}

/* ----- render pesan ----- */
function draw(list){
  const box=$('msgs'),stick=box.scrollTop+box.clientHeight>=box.scrollHeight-60||!box.children.length||box.firstChild.className==='wel'||box.firstChild.className==='sk';
  const fresh=seen!==null;box.innerHTML='';
  const c=chOf(chId);
  if(!list.length){const w=el('div','wel');w.append(el('h3','','Selamat datang di '+(c&&!isThread(c)?'#':'')+(c?c.name:'')+'!'),el('p','','Ini awal dari percakapan ini.'));box.appendChild(w);seen=new Set();return}
  let prev=null;
  list.forEach(m=>{
    const day=new Date(m.timestamp).toDateString();
    if(!prev||new Date(prev.timestamp).toDateString()!==day)box.appendChild(el('div','dv',new Date(m.timestamp).toLocaleDateString('id-ID',{day:'numeric',month:'long',year:'numeric'})));
    const same=prev&&prev.author.id===m.author.id&&!m.referenced_message&&new Date(prev.timestamp).toDateString()===day&&(new Date(m.timestamp)-new Date(prev.timestamp))<420000&&box.lastChild&&box.lastChild.className.indexOf('dv')<0;
    prev=m;
    const d=el('div','msg'+(same?'':' first')+(fresh&&!seen.has(m.id)?' new':''));
    if(m.referenced_message){
      const rm=m.referenced_message,rf=el('div','ref'),ri=el('img');ri.src=avatar(rm.author,32);
      const rt=el('span');rt.appendChild(rich(rm.content||'[lampiran]'));rf.append(ri,el('b','',dnU(rm.author)),rt);d.appendChild(rf);
    }
    if(same){d.appendChild(el('span','tm',hm(m.timestamp)))}
    else{
      const p=el('img','pic');p.src=avatar(m.author);p.onclick=()=>{const mm=mmap[m.author.id];if(mm)openProfile(mm)};
      d.appendChild(p);
      const h=el('div','hd'),b=el('b','',dnU(m.author));const col=colorOf(mmap[m.author.id]);if(col)b.style.color=col;
      b.onclick=p.onclick;h.append(b);
      if(m.author.bot)h.appendChild(el('span','tag','BOT'));
      h.appendChild(el('small','',fmt(m.timestamp)));if(m.pinned)h.appendChild(el('small','','📌'));d.appendChild(h);
    }
    if(m.content){const t=el('div','tx');t.appendChild(rich(m.content));if(m.edited_timestamp)t.appendChild(el('small','',' (diedit)'));d.appendChild(t)}
    else if(!(m.attachments||[]).length&&!(m.embeds||[]).length&&m.type!==0&&m.type!==19){d.appendChild(el('div','sys','[pesan sistem]'))}
    (m.attachments||[]).forEach(a=>{
      const w=el('div','att');
      if((a.content_type||'').startsWith('image/')){const i=el('img');i.src=a.url;i.loading='lazy';w.appendChild(i)}
      else{const l=el('a','',a.filename);l.href=a.url;l.target='_blank';l.rel='noopener';w.appendChild(l)}
      d.appendChild(w);
    });
    (m.embeds||[]).forEach(e=>{
      const img=e.image&&e.image.url||(e.type==='image'||e.type==='gifv'?(e.thumbnail&&e.thumbnail.url):null);
      if(!e.title&&!e.description&&!(e.fields||[]).length&&!img)return;
      const w=el('div','emb');if(e.color)w.style.borderColor='#'+e.color.toString(16).padStart(6,'0');
      if(e.author&&e.author.name)w.appendChild(el('div','ea',e.author.name));
      if(e.title){if(e.url){const a=el('a','et',e.title);a.href=e.url;a.target='_blank';a.rel='noopener';w.appendChild(a)}else w.appendChild(el('b','',e.title))}
      if(e.description)w.appendChild(el('div','',e.description));
      if((e.fields||[]).length){const g=el('div','efs');e.fields.forEach(f=>{const x=el('div','ef');x.append(el('b','',f.name),el('div','',f.value));g.appendChild(x)});w.appendChild(g)}
      if(img){const i=el('img','ei');i.src=img;i.loading='lazy';w.appendChild(i)}
      if(e.footer&&e.footer.text)w.appendChild(el('div','eft',e.footer.text));
      d.appendChild(w);
    });
    if(m.thread){const t=el('div','thr','🧵 '+m.thread.name+' • '+(m.thread.message_count||0)+' pesan');t.onclick=()=>{extraTh[m.thread.id]=m.thread;openChannel(m.thread.id)};d.appendChild(t)}
    if(m.reactions&&m.reactions.length){
      const rw=el('div','rxs');
      m.reactions.forEach(r=>{
        const b=el('button','rx'+(r.me?' on':'')),e=r.emoji;
        if(e.id){const i=el('img');i.src=`https://cdn.discordapp.com/emojis/${e.id}.${e.animated?'gif':'png'}?size=32`;b.appendChild(i)}else b.append(e.name+' ');
        b.append(String(r.count));b.onclick=()=>react(m,e,r.me);rw.appendChild(b);
      });
      const add=el('button','rx','＋');add.onclick=ev=>{ev.stopPropagation();emojiPick(add,x=>react(m,x,false))};rw.appendChild(add);
      d.appendChild(rw);
    }
    const tl=el('div','tools');
    const tb=(t,title,fn)=>{const b=el('button','',t);b.title=title;b.onclick=ev=>{ev.stopPropagation();fn(b)};tl.appendChild(b)};
    tb('↩','Balas',()=>{replyTo=m;$('rtxt').innerHTML='';$('rtxt').append('Membalas ',el('b','',dnU(m.author)));$('rbar').hidden=false;$('msg').focus()});
    tb('😀','Beri reaksi',b=>emojiPick(b,x=>react(m,x,false)));
    if(c&&(c.type===0||c.type===5))tb('🧵','Buat thread',()=>createThread(m));
    tb(m.pinned?'📍':'📌',m.pinned?'Lepas pin':'Pin pesan',()=>pinOp(m,!m.pinned).catch(e=>toast(e.message,true)));
    if(m.author.id===me.id)tb('✏️','Edit pesan',()=>editMsg(m));
    tb('🗑','Hapus pesan',()=>delMsg(m));
    d.appendChild(tl);box.appendChild(d);
  });
  seen=new Set(list.map(m=>m.id));
  if(stick)box.scrollTop=box.scrollHeight;
}

/* ----- moderasi member ----- */
function modRow(m){
  if(m._block||m.user.id===me.id)return null;
  const row=el('div','pact');row.style.flexWrap='wrap';
  const mk=(t,cls,fn)=>{const b=el('button','btn '+cls,t);b.onclick=fn;row.appendChild(b)};
  mk('Nickname','sec',()=>nickModal(m));mk('Timeout','sec',()=>timeoutModal(m));mk('Ban','danger',()=>banModal(m));
  return row;
}
function nickModal(m){
  let n;
  modal('Ubah Nickname — '+dn(m),b=>{n=mkInput('text',m.nick||'','Kosongkan untuk reset',32);b.appendChild(mkField('Nickname',n))},[{label:'Batal',cls:'sec',fn:()=>{}},{label:'Simpan',fn:async()=>{
    const r=await call('PATCH',`/guilds/${G}/members/${m.user.id}`,{nick:n.value.trim()||null},'Via Bot Panel');
    m.nick=r.nick;renderMembers();openProfile(m);toast('Nickname diubah');
  }}]);
}
function timeoutModal(m){
  let s;
  modal('Timeout — '+dn(m),b=>{s=mkSelect([[60,'60 detik'],[300,'5 menit'],[600,'10 menit'],[3600,'1 jam'],[86400,'1 hari'],[604800,'1 minggu'],[0,'Hapus timeout']],600);b.appendChild(mkField('Durasi',s,'Member tidak bisa chat / bicara selama timeout. Maksimal 28 hari.'))},[{label:'Batal',cls:'sec',fn:()=>{}},{label:'Terapkan',fn:async()=>{
    const v=+s.value,until=v?new Date(Date.now()+v*1000).toISOString():null;
    const r=await call('PATCH',`/guilds/${G}/members/${m.user.id}`,{communication_disabled_until:until},'Via Bot Panel');
    m.communication_disabled_until=r.communication_disabled_until;openProfile(m);toast(v?'Timeout diterapkan':'Timeout dihapus');
  }}]);
}
function banModal(m){
  let rs,dl;
  modal('Ban — '+dn(m),b=>{rs=mkInput('text','','Alasan (masuk audit log)',200);dl=mkSelect([[0,'Jangan hapus pesan'],[86400,'Hapus pesan 1 hari terakhir'],[604800,'Hapus pesan 7 hari terakhir']],0);b.append(mkField('Alasan',rs),mkField('Hapus pesan',dl))},[{label:'Batal',cls:'sec',fn:()=>{}},{label:'Ban',cls:'danger',fn:async()=>{
    await call('PUT',`/guilds/${G}/bans/${m.user.id}`,{delete_message_seconds:+dl.value},rs.value.trim()||'Via Bot Panel');
    drop(m.user.id);closePop();toast('Di-ban: '+dn(m));
  }}]);
}

/* ----- halaman ban ----- */
async function loadBans(){
  const box=$('v-bans');box.innerHTML='';
  box.append(el('h2','','Daftar Ban'),el('div','hint','Member yang di-ban. Klik Unban untuk mengizinkan mereka bergabung lagi.'));
  const row=el('div','row');row.style.marginTop='8px';
  const id=mkInput('text','','ID user untuk di-ban',25),rs=mkInput('text','','Alasan (opsional)',200);
  const bb=el('button','btn danger','Ban via ID');bb.style.flex='none';
  bb.onclick=async()=>{
    const v=id.value.trim();if(!/^\d{15,25}$/.test(v)){toast('ID tidak valid',true);return}
    if(!confirm('Ban user dengan ID '+v+'?'))return;
    try{await call('PUT',`/guilds/${G}/bans/${v}`,{},rs.value.trim()||'Via Bot Panel');toast('User di-ban');loadBans()}catch(e){toast(e.message,true)}
  };
  const w1=el('div');w1.append(id);const w2=el('div');w2.append(rs);row.append(w1,w2,bb);box.appendChild(row);
  const q=mkInput('text','','Cari di daftar ban…');q.style.marginTop='14px';box.appendChild(q);
  const list=el('div','klist');list.style.maxHeight='none';box.appendChild(list);
  const paint=()=>{
    list.innerHTML='';const s=q.value.toLowerCase();
    const f=bansCache.filter(b=>!s||(b.user.username+' '+(b.user.global_name||'')+' '+b.user.id+' '+(b.reason||'')).toLowerCase().includes(s));
    if(!f.length)list.appendChild(el('div','hint','Tidak ada data.')).style.padding='12px';
    f.forEach(b=>{
      const r=el('div','k');const im=el('img');im.src=avatar(b.user);
      const n=el('div','n',(b.user.global_name||b.user.username)+'  ');n.appendChild(el('small','',b.user.id));
      const rz=el('div','s',b.reason||'tanpa alasan');
      const u=el('button','btn sec','Unban');u.onclick=async()=>{if(!confirm('Unban '+b.user.username+'?'))return;try{await call('DELETE',`/guilds/${G}/bans/${b.user.id}`,undefined,'Via Bot Panel');bansCache=bansCache.filter(x=>x.user.id!==b.user.id);toast('Di-unban');paint()}catch(e){toast(e.message,true)}};
      r.style.cursor='default';r.append(im,n,rz,u);list.appendChild(r);
    });
  };
  q.oninput=paint;
  list.appendChild(el('div','hint','Memuat…')).style.padding='12px';
  try{bansCache=await call('GET',`/guilds/${G}/bans?limit=1000`);paint()}catch(e){list.innerHTML='';list.appendChild(el('div','hint','Gagal memuat: '+e.message+' (butuh izin Ban Members)')).style.padding='12px'}
}

/* ----- halaman role ----- */
async function refreshRoles(){
  const rr=await call('GET',`/guilds/${G}/roles`);
  roles={};rr.forEach(r=>roles[r.id]=r);
  const sel=$('role');sel.innerHTML='<option value="">Semua role</option>';
  Object.values(roles).filter(r=>r.id!==G).sort((a,b)=>b.position-a.position).forEach(r=>sel.add(new Option(r.name,r.id)));
  renderRoles();renderMembers();
}
function renderRoles(){
  const box=$('v-roles');box.innerHTML='';
  const hd=el('div','fh'),t=el('div');t.append(el('h2','','Role'),el('div','hint','Kelola role server. Role hanya bisa diubah jika posisinya di bawah role bot.'));
  const nb=el('button','btn','＋ Buat role');nb.onclick=()=>roleModal(null);hd.append(t,nb);box.appendChild(hd);
  const cnt={};members.forEach(m=>m.roles.forEach(id=>cnt[id]=(cnt[id]||0)+1));
  const list=el('div','klist');list.style.maxHeight='none';list.style.marginTop='16px';
  Object.values(roles).sort((a,b)=>b.position-a.position).forEach((r,i)=>{
    const row=el('div','rr');row.style.animationDelay=(i*20)+'ms';
    const d=el('i');d.style.background=r.color?'#'+r.color.toString(16).padStart(6,'0'):'#99aab5';
    const n=el('div','n',r.id===G?'@everyone':r.name);
    const info=el('div','s',(r.id===G?members.length:(cnt[r.id]||0))+' member'+(r.managed?' • 🤖 bot':'')+(r.hoist?' • 📌 dipisah':''));
    const ok=r.id===G||manageable(r);
    const e=el('button','btn sec',ok?'Edit':'🔒');e.disabled=!ok;e.title=ok?'Edit role':'Posisi di atas / sama dengan role bot';e.onclick=()=>roleModal(r);
    row.append(d,n,info,e);
    if(r.id!==G&&manageable(r)){const x=el('button','btn danger','Hapus');x.onclick=async()=>{if(!confirm('Hapus role "'+r.name+'"?'))return;try{await call('DELETE',`/guilds/${G}/roles/${r.id}`,undefined,'Via Bot Panel');toast('Role dihapus');await refreshRoles()}catch(er){toast(er.message,true)}};row.appendChild(x)}
    list.appendChild(row);
  });
  box.appendChild(list);
}
function roleModal(r){
  const ev=r&&r.id===G;let nm,col,nocol,hoist,ment;const pc=[];
  const has=b=>r?((BigInt(r.permissions)>>BigInt(b))&1n)===1n:false;
  modal(r?(ev?'Permission @everyone':'Edit Role — '+r.name):'Buat Role',b=>{
    if(!ev){
      nm=mkInput('text',r?r.name:'Role baru','',100);col=mkInput('color',r&&r.color?'#'+r.color.toString(16).padStart(6,'0'):'#99aab5');col.style.cssText='height:40px;padding:2px';
      nocol=mkCheck('Tanpa warna',!r||!r.color);hoist=mkCheck('Tampilkan terpisah di daftar member',r&&r.hoist);ment=mkCheck('Boleh di-mention semua orang',r&&r.mentionable);
      b.append(mkField('Nama',nm),mkField('Warna',col),nocol,hoist,ment);
    }
    b.appendChild(el('label','lb','Permission'));
    const g=el('div','pgr');
    PERMS.forEach(([n,bit])=>{const k=mkCheck(n,has(bit));k.title='bit '+bit;g.appendChild(k);pc.push([bit,k])});
    b.appendChild(g);
  },[{label:'Batal',cls:'sec',fn:()=>{}},{label:r?'Simpan':'Buat',fn:async()=>{
    let bits=0n;pc.forEach(([bit,k])=>{if(k.cb.checked)bits|=1n<<BigInt(bit)});
    if(r){let known=0n;PERMS.forEach(([,bit])=>known|=1n<<BigInt(bit));bits|=BigInt(r.permissions)&~known}
    const body={permissions:bits.toString()};
    if(!ev){body.name=nm.value.trim();if(!body.name)throw new Error('Nama wajib diisi');body.color=nocol.cb.checked?0:parseInt(col.value.slice(1),16);body.hoist=hoist.cb.checked;body.mentionable=ment.cb.checked}
    if(r)await call('PATCH',`/guilds/${G}/roles/${r.id}`,body,'Via Bot Panel');else await call('POST',`/guilds/${G}/roles`,body,'Via Bot Panel');
    toast(r?'Role disimpan':'Role dibuat');await refreshRoles();
  }}],{wide:true});
}

/* ----- tombol top bar ----- */
$('tb-back').onclick=()=>{const c=chOf(chId);if(c&&c.parent_id)openChannel(c.parent_id)};
$('tb-th').onclick=openThreads;
$('tb-pin').onclick=openPins;
$('tb-inv').onclick=createInvite;
$('tb-edit').onclick=()=>editChannel(chOf(chId));
$('embbtn').onclick=composeEmbed;
