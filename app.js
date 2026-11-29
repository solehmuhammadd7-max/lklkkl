const API=location.protocol.startsWith('http')?'/api/v10':'https://discord.com/api/v10';
const $=id=>document.getElementById(id);
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
let members=[],mmap={},roles={},channels=[],cats=[],me=null,appInfo=null,botMem=null,guild=null,botTop=0,G='',cur=null,replyTo=null,chId=null,view='chat',sig='',seen=null,pend={},selected=new Set(),running=false,poll=null;
const collapsed=new Set();

const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let tt;function toast(m,bad){const t=$('toast');t.hidden=true;void t.offsetWidth;t.textContent=m;t.className=bad?'bad':'';t.hidden=false;clearTimeout(tt);tt=setTimeout(()=>t.hidden=true,4200)}
const hashExt=h=>h&&h.indexOf('a_')===0?'gif':'png';
const avatar=(u,s=64)=>u.avatar?`https://cdn.discordapp.com/avatars/${u.id}/${u.avatar}.${hashExt(u.avatar)}?size=${s}`:`https://cdn.discordapp.com/embed/avatars/${Number((BigInt(u.id)>>22n)%6n)}.png`;
const bannerUrl=u=>u.banner?`https://cdn.discordapp.com/banners/${u.id}/${u.banner}.${hashExt(u.banner)}?size=600`:null;
const dn=m=>m.nick||m.user.global_name||m.user.username;
const dnU=u=>mmap[u.id]?dn(mmap[u.id]):(u.global_name||u.username);
const fmt=d=>new Date(d).toLocaleString('id-ID',{day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'});
const hm=d=>new Date(d).toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit'});
const snow=id=>new Date(Number(BigInt(id)>>22n)+1420070400000);
const topPos=m=>Math.max(0,...m.roles.map(id=>roles[id]?.position||0));
const errMsg=async r=>{const j=await r.json().catch(()=>({}));return `${r.status} ${j.message||''}`.trim()};
const JH={'Content-Type':'application/json'};
function colorOf(m){if(!m)return '';let b=null;m.roles.forEach(id=>{const r=roles[id];if(r&&r.color&&(!b||r.position>b.position))b=r});return b?'#'+b.color.toString(16).padStart(6,'0'):''}
const manageable=r=>r.id!==G&&!r.managed&&r.position<botTop;

async function api(path,opts={}){
  for(let i=0;i<5;i++){
    let r;
    try{r=await fetch(API+path,{...opts,headers:{'Authorization':'Bot '+$('token').value.trim(),...(opts.headers||{})}})}
    catch(e){throw new Error('Gagal terhubung ke server/Discord. Pastikan dibuka dari link Vercel.')}
    if(r.status===429){const j=await r.json().catch(()=>({}));await sleep((j.retry_after||1)*1000+100);continue}
    return r;
  }
  throw new Error('Terlalu banyak rate limit');
}

/* ===== tema & aksen ===== */
const THEMES=[['dark','Gelap','#313338'],['midnight','Midnight','#000'],['light','Terang','#fff']];
const ACC={Blurple:['#5865f2','#4752c4'],Hijau:['#23a55a','#1a8244'],Pink:['#eb459f','#c4337f'],Oranye:['#f0883e','#c96a26'],Teal:['#13b5b1','#0e8a87'],Merah:['#ed4245','#c03537']};
const store={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
function setTheme(t){if(t==='dark')delete document.documentElement.dataset.theme;else document.documentElement.dataset.theme=t;store.set('theme',t);drawLook()}
function setAccent(n){
  const [a,b]=ACC[n]||ACC.Blurple,s=document.documentElement.style;
  const r=parseInt(a.slice(1,3),16),g=parseInt(a.slice(3,5),16),bl=parseInt(a.slice(5,7),16);
  s.setProperty('--accent',a);s.setProperty('--accent2',b);
  s.setProperty('--mbg',`rgba(${r},${g},${bl},.3)`);s.setProperty('--glow',`rgba(${r},${g},${bl},.45)`);
  const t=x=>Math.round(x+(255-x)*.6).toString(16).padStart(2,'0');s.setProperty('--mfg','#'+t(r)+t(g)+t(bl));
  store.set('accent',n);drawLook();
}
function drawLook(){
  const th=store.get('theme')||'dark',ac=store.get('accent')||'Blurple';
  const T=$('themes'),A=$('accents');if(!T)return;T.innerHTML='';A.innerHTML='';
  THEMES.forEach(([k,n,c])=>{const b=el('button','thb'+(th===k?' on':''));const i=el('i');i.style.background=c;i.style.border='1px solid var(--line)';b.append(i,n);b.onclick=()=>setTheme(k);T.appendChild(b)});
  Object.keys(ACC).forEach(n=>{const b=el('button','sw'+(ac===n?' on':''));b.style.background=ACC[n][0];b.title=n;b.onclick=()=>setAccent(n);A.appendChild(b)});
}
{const t=store.get('theme');if(t&&t!=='dark')document.documentElement.dataset.theme=t;setAccent(store.get('accent')||'Blurple')}
$('outbtn').onclick=()=>{if(confirm('Keluar dan hapus token dari halaman ini?'))location.reload()};

/* ===== login ===== */
const lerr=t=>{const e=$('lerr');e.textContent=t;e.classList.remove('sh');void e.offsetWidth;if(t)e.classList.add('sh')};
$('lbtn').onclick=connect;
['token','guild'].forEach(i=>$(i).onkeydown=e=>{if(e.key==='Enter')connect()});
async function connect(){
  G=$('guild').value.trim();
  if(!$('token').value.trim()||!G){lerr('Isi token dan Guild ID.');return}
  $('lbtn').disabled=true;$('lbtn').classList.add('load');$('lbtn').firstChild.nodeValue='Menghubungkan';lerr('');
  try{
    const [gr,rr,mr,cr,ar]=await Promise.all([api(`/guilds/${G}`),api(`/guilds/${G}/roles`),api('/users/@me'),api(`/guilds/${G}/channels`),api('/applications/@me')]);
    if(mr.status===401)throw new Error('Token tidak valid.');
    if(!gr.ok)throw new Error('Gagal ambil server ('+await errMsg(gr)+'). Pastikan bot sudah masuk ke server.');
    guild=await gr.json();me=await mr.json();appInfo=ar.ok?await ar.json():null;
    roles={};(await rr.json()).forEach(r=>roles[r.id]=r);
    const chs=cr.ok?await cr.json():[];
    cats=chs.filter(c=>c.type===4).sort((a,b)=>a.position-b.position);
    channels=chs.filter(c=>c.type!==4&&TYPE[c.type]).sort((a,b)=>a.position-b.position);
    const bm=await api(`/guilds/${G}/members/${me.id}`);
    if(bm.ok){botMem=await bm.json();botTop=topPos(botMem)}
    members=[];let after='0',memFail=false;
    while(true){
      const r=await api(`/guilds/${G}/members?limit=1000&after=${after}`);
      if(!r.ok){memFail=true;break}
      const b=await r.json();members.push(...b);
      if(b.length<1000)break;after=b[b.length-1].user.id;
    }
    prep();
    await loadThreads(true,true);
    $('login').hidden=true;$('app').hidden=false;buildUI();
    if(memFail)toast('Daftar member gagal dimuat — aktifkan Server Members Intent.',true);
  }catch(e){lerr(e.message)}
  $('lbtn').disabled=false;$('lbtn').classList.remove('load');$('lbtn').firstChild.nodeValue='Masuk';
}
function prep(){
  mmap={};members.forEach(m=>mmap[m.user.id]=m);
  members.forEach(m=>{m._top=topPos(m);m._block=m.user.id===guild.owner_id?'owner':m.user.id===me.id?'bot ini':m._top>=botTop?'role lebih tinggi':null});
}
function refreshBot(){
  $('meav').src=avatar(me);$('mename').textContent=me.global_name||me.username;
  if(mmap[me.id])mmap[me.id].user=me;
}
function buildUI(){
  const s=$('srv');s.innerHTML='';
  if(guild.icon){const i=el('img');i.src=`https://cdn.discordapp.com/icons/${guild.id}/${guild.icon}.png?size=96`;s.appendChild(i)}
  else s.textContent=guild.name.split(/\s+/).map(w=>w[0]).join('').slice(0,3);
  $('sname').textContent=guild.name;refreshBot();
  const sel=$('role');sel.innerHTML='<option value="">Semua role</option>';
  Object.values(roles).filter(r=>r.id!==G).sort((a,b)=>b.position-a.position).forEach(r=>sel.add(new Option(r.name,r.id)));
  renderMembers();renderKick();drawLook();
  {const f=channels.find(c=>c.type===0||c.type===5)||channels.find(isChat)||channels[0];if(f)openChannel(f.id);else{view='chat';chId=null;show();$('msgs').innerHTML='';$('msgs').appendChild(wel('Tidak ada channel yang terlihat oleh bot.'))}}
  clearInterval(poll);poll=setInterval(()=>{if(!document.hidden)loadMsgs()},4000);clearInterval(thPoll);thPoll=setInterval(()=>{if(!document.hidden)loadThreads()},20000);
}

function skeleton(){
  const b=$('msgs');b.innerHTML='';
  for(let i=0;i<6;i++){const r=el('div','sk');r.appendChild(el('i'));const d=el('div');[40+i*7%30,90-i*9%40,60].forEach((w,j)=>{if(j<=(i%3)){const x=el('b');x.style.width=w+'%';d.appendChild(x)}});r.appendChild(d);b.appendChild(r)}
}
const closeNav=()=>{$('nav').classList.remove('open');$('bd').classList.remove('on');$('mem').classList.remove('open')};
$('burger').onclick=()=>{$('nav').classList.add('open');$('bd').classList.add('on')};
$('mtog').onclick=()=>{$('mem').classList.toggle('open');if(window.innerWidth<=900)$('bd').classList.toggle('on',$('mem').classList.contains('open'))};
$('bd').onclick=closeNav;
$('who').onclick=()=>{view='prof';fillProfile();show();closeNav()};

/* ===== member panel ===== */
function memItem(m){
  const d=el('div','mem'),i=el('img');i.src=avatar(m.user);
  const n=el('span','n',dn(m));const c=colorOf(m);if(c)n.style.color=c;
  d.append(i,n);if(m.user.bot)d.appendChild(el('span','tag','BOT'));
  d.onclick=()=>openProfile(m);return d;
}
function renderMembers(){
  const q=$('msearch').value.toLowerCase().trim(),box=$('mlist');box.innerHTML='';
  const f=members.filter(m=>!q||(dn(m)+' '+m.user.username).toLowerCase().includes(q)||m.user.id===q);
  const g={};
  f.forEach(m=>{let b=null;m.roles.forEach(id=>{const r=roles[id];if(r&&r.hoist&&(!b||r.position>b.position))b=r});const k=b?b.id:'_';(g[k]=g[k]||[]).push(m)});
  const keys=Object.keys(g).sort((a,b)=>(a==='_'?-1:roles[a].position)-(b==='_'?-1:roles[b].position)).reverse();
  let n=0;
  for(const k of keys){
    const arr=g[k].sort((a,b)=>dn(a).localeCompare(dn(b)));
    box.appendChild(el('div','gh',(k==='_'?'Member':roles[k].name)+' — '+arr.length));
    for(const m of arr){if(n>=400)break;n++;box.appendChild(memItem(m))}
    if(n>=400){box.appendChild(el('div','hint','Menampilkan 400 pertama dari '+f.length+'. Pakai pencarian.'));break}
  }
  if(!f.length)box.appendChild(el('div','hint',members.length?'Tidak ditemukan.':'Daftar member kosong.'));
}
$('msearch').oninput=renderMembers;

/* ===== profil member (popout) ===== */
function openProfile(m){
  cur=m;const u=m.user,pop=$('pop');pop.innerHTML='';
  const x=el('button','pclose','✕');x.onclick=closePop;
  const av=el('img','pav');av.src=avatar(u,128);
  const body=el('div','pbody');
  const nm=el('div','pn',dn(m));const c=colorOf(m);if(c)nm.style.color=c;
  body.append(nm,el('div','pu',u.username+(u.bot?'  • BOT':'')));
  const s1=el('div','ps');
  s1.append(el('div','pl','Bergabung ke server'),el('div','',m.joined_at?fmt(m.joined_at):'-'),el('div','pl','Akun dibuat'),el('div','',fmt(snow(u.id))),el('div','pl','ID'),el('div','',u.id));
  if(m.communication_disabled_until&&new Date(m.communication_disabled_until)>new Date())s1.append(el('div','pl','Timeout sampai'),el('div','',fmt(m.communication_disabled_until)));
  const s2=el('div','ps');s2.appendChild(el('div','pl','Role'));
  const rs=m.roles.map(id=>roles[id]).filter(Boolean).sort((a,b)=>b.position-a.position);
  if(!rs.length)s2.appendChild(el('div','hint','Tidak ada role'));
  rs.forEach(r=>{
    const ch=el('span','chip'),d=el('i');d.style.background=r.color?'#'+r.color.toString(16).padStart(6,'0'):'#99aab5';
    ch.append(d,el('span','',r.name));
    if(manageable(r)){const b=el('button','','✕');b.title='Cabut role';b.onclick=()=>roleAct('DELETE',r);ch.appendChild(b)}
    s2.appendChild(ch);
  });
  const opts=Object.values(roles).filter(r=>manageable(r)&&!m.roles.includes(r.id)).sort((a,b)=>b.position-a.position);
  if(opts.length){
    s2.appendChild(el('div','pl','Tambah role'));
    const row=el('div');row.style.cssText='display:flex;gap:8px';
    const sel=el('select','fld');opts.forEach(r=>sel.add(new Option(r.name,r.id)));
    const b=el('button','btn','Tambah');b.onclick=()=>roleAct('PUT',roles[sel.value]);
    row.append(sel,b);s2.appendChild(row);
  }
  const act=el('div','pact');
  const mb=el('button','btn sec','Mention');mb.onclick=()=>{closePop();if(view!=='chat'||!chId){if(channels.length)openChannel(chId||channels[0].id)}$('msg').value+=`<@${u.id}> `;$('msg').focus()};
  act.appendChild(mb);
  if(!m._block){const kb=el('button','btn danger','Kick');kb.onclick=()=>kickOne(m);act.appendChild(kb)}
  body.append(s1,s2,act);const mr=modRow(m);if(mr)body.appendChild(mr);
  pop.append(x,el('div','ban'),av,body);
  $('ov').hidden=false;
}
const closePop=()=>{$('ov').hidden=true};
$('ov').onclick=e=>{if(e.target===$('ov'))closePop()};
document.onkeydown=e=>{if(e.key==='Escape'){closePop();closeModal();closeEmo()}};
async function roleAct(method,r){
  if(!r||!cur)return;
  if(method==='DELETE'&&!confirm(`Cabut role "${r.name}" dari ${dn(cur)}?`))return;
  try{
    const res=await api(`/guilds/${G}/members/${cur.user.id}/roles/${r.id}`,{method,headers:{'X-Audit-Log-Reason':encodeURIComponent('Via Bot Panel')}});
    if(res.ok){
      cur.roles=method==='PUT'?[...cur.roles,r.id]:cur.roles.filter(x=>x!==r.id);cur._top=topPos(cur);
      toast((method==='PUT'?'Role ditambahkan: ':'Role dicabut: ')+r.name);
      openProfile(cur);renderMembers();
    }else toast('Gagal: '+await errMsg(res)+' (cek izin Manage Roles & posisi role bot)',true);
  }catch(e){toast(e.message,true)}
}
async function kickOne(m){
  if(!confirm(`Kick ${dn(m)} dari "${guild.name}"?`))return;
  try{
    const r=await api(`/guilds/${G}/members/${m.user.id}`,{method:'DELETE',headers:{'X-Audit-Log-Reason':encodeURIComponent('Via Bot Panel')}});
    if(r.ok){drop(m.user.id);closePop();toast('Member di-kick: '+dn(m))}else toast('Gagal kick: '+await errMsg(r),true);
  }catch(e){toast(e.message,true)}
}
function drop(id){members=members.filter(x=>x.user.id!==id);delete mmap[id];selected.delete(id);renderMembers();renderKick()}

/* ===== edit profil bot ===== */
function fillProfile(){
  pend={};
  $('pf-name').value=me.username;
  $('pf-about').value=appInfo?(appInfo.description||''):'';
  $('pf-about').disabled=!appInfo;
  $('pf-abh').textContent=appInfo?'Bio bot disimpan sebagai deskripsi aplikasi dan tampil di profil bot.':'Bio tidak bisa dimuat (bot tidak bisa membaca data aplikasinya).';
  $('pf-nick').value=botMem?.nick||'';
  $('pf-res').innerHTML='';
  updPreview();
}
function curBanner(){return pend.banner!==undefined?pend.banner:bannerUrl(me)}
function curAvatar(){return pend.avatar!==undefined?(pend.avatar||avatar({id:me.id,avatar:null},256)):avatar(me,256)}
function updPreview(){
  const av=curAvatar(),bn=curBanner();
  $('th-av').style.backgroundImage=`url("${av}")`;
  $('th-bn').style.backgroundImage=bn?`url("${bn}")`:'none';
  $('pv-av').style.backgroundImage=`url("${av}")`;
  const pb=$('pv-bn');pb.style.backgroundImage=bn?`url("${bn}")`:'none';
  pb.style.backgroundColor=!bn&&me.accent_color?'#'+me.accent_color.toString(16).padStart(6,'0'):'';
  $('pv-name').textContent=$('pf-name').value||me.username;
  $('pv-user').textContent=($('pf-name').value||me.username).toLowerCase();
  const ab=$('pf-about').value;$('pv-about').textContent=ab||'(belum ada bio)';
  $('pf-cnt').textContent=ab.length+'/400';
  $('pv-nick').textContent=$('pf-nick').value||'(tidak ada)';
}
['pf-name','pf-about','pf-nick'].forEach(i=>$(i).oninput=updPreview);
function prepImg(file,w,h,jpeg){
  return new Promise((res,rej)=>{
    if(!file.type.startsWith('image/'))return rej(new Error('File harus berupa gambar'));
    const fr=new FileReader();
    fr.onerror=()=>rej(new Error('Gagal membaca file'));
    fr.onload=()=>{
      if(file.type==='image/gif'){if(file.size>2.5*1024*1024)return rej(new Error('GIF maksimal 2.5 MB'));return res(fr.result)}
      const im=new Image();im.onerror=()=>rej(new Error('Gambar tidak valid'));
      im.onload=()=>{
        const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');
        const s=Math.max(w/im.width,h/im.height),dw=im.width*s,dh=im.height*s;
        if(jpeg){x.fillStyle='#000';x.fillRect(0,0,w,h)}
        x.drawImage(im,(w-dw)/2,(h-dh)/2,dw,dh);
        res(jpeg?c.toDataURL('image/jpeg',.9):c.toDataURL('image/png'));
      };
      im.src=fr.result;
    };
    fr.readAsDataURL(file);
  });
}
$('pf-avf').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{pend.avatar=await prepImg(f,512,512,false);updPreview()}catch(x){toast(x.message,true)}};
$('pf-bnf').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{pend.banner=await prepImg(f,1020,360,true);updPreview()}catch(x){toast(x.message,true)}};
$('pf-avx').onclick=()=>{pend.avatar=null;updPreview()};
$('pf-bnx').onclick=()=>{pend.banner=null;updPreview()};
$('pf-reset').onclick=fillProfile;
$('pf-save').onclick=async()=>{
  const btn=$('pf-save');btn.disabled=true;btn.classList.add('load');
  const out=[];
  try{
    const b={},un=$('pf-name').value.trim();
    if(un&&un!==me.username)b.username=un;
    if(pend.avatar!==undefined)b.avatar=pend.avatar;
    if(pend.banner!==undefined)b.banner=pend.banner;
    if(Object.keys(b).length){
      const r=await api('/users/@me',{method:'PATCH',headers:JH,body:JSON.stringify(b)});
      if(r.ok){me=await r.json();delete pend.avatar;delete pend.banner;out.push(['ok','✓ Nama / avatar / banner tersimpan'])}
      else out.push(['er','✗ Profil: '+await errMsg(r)]);
    }
    const ab=$('pf-about').value;
    if(appInfo&&ab!==(appInfo.description||'')){
      const r=await api('/applications/@me',{method:'PATCH',headers:JH,body:JSON.stringify({description:ab})});
      if(r.ok){appInfo=await r.json();out.push(['ok','✓ Bio tersimpan'])}else out.push(['er','✗ Bio: '+await errMsg(r)]);
    }
    const nk=$('pf-nick').value.trim();
    if(nk!==(botMem?.nick||'')){
      const r=await api(`/guilds/${G}/members/@me`,{method:'PATCH',headers:JH,body:JSON.stringify({nick:nk||null})});
      if(r.ok){botMem=await r.json();if(mmap[me.id])mmap[me.id].nick=botMem.nick;out.push(['ok','✓ Nickname server tersimpan'])}
      else out.push(['er','✗ Nickname: '+await errMsg(r)+' (butuh izin Change Nickname)']);
    }
    if(!out.length)out.push(['','Tidak ada perubahan.']);
  }catch(e){out.push(['er','✗ '+e.message])}
  $('pf-res').innerHTML='';out.forEach(([c,t])=>{const d=el('div',c,t);d.style.animation='fadeUp .3s';$('pf-res').appendChild(d)});
  if(out.some(o=>o[0]==='ok'))toast('Profil diperbarui');
  refreshBot();renderMembers();updPreview();
  btn.disabled=false;btn.classList.remove('load');
};

/* ===== chat ===== */
const wel=t=>{const d=el('div','wel');d.appendChild(el('p','',t));return d};
function rich(t){
  const f=document.createDocumentFragment(),re=/<@!?(\d+)>|<@&(\d+)>|<#(\d+)>|@everyone|@here/g;let i=0,m;
  while((m=re.exec(t))){
    if(m.index>i)f.append(t.slice(i,m.index));
    const s=el('span','mention');
    s.textContent=m[1]?'@'+(mmap[m[1]]?dn(mmap[m[1]]):m[1]):m[2]?'@'+(roles[m[2]]?.name||'role'):m[3]?'#'+(chOf(m[3])?.name||'channel'):m[0];
    f.append(s);i=re.lastIndex;
  }
  if(i<t.length)f.append(t.slice(i));return f;
}
async function loadMsgs(){
  if(view!=='chat'||!chId)return;const cid=chId;
  try{
    const r=await api(`/channels/${cid}/messages?limit=50`);
    if(cid!==chId)return;
    if(!r.ok){if(sig!=='err'){sig='err';const b=$('msgs');b.innerHTML='';b.appendChild(wel('Tidak bisa membaca channel ini ('+await errMsg(r)+'). Cek izin View Channel & Read Message History untuk bot.'))}return}
    const list=(await r.json()).reverse();
    const ns=list.map(m=>m.id+(m.edited_timestamp||'')).join(',');
    if(ns===sig)return;sig=ns;draw(list);
  }catch(e){}
}
$('rx').onclick=()=>{replyTo=null;$('rbar').hidden=true};
async function sendMsg(){
  const text=$('msg').value.trim();if(!chId||!text)return;
  $('send').disabled=true;
  try{
    const body={content:text};
    if(replyTo)body.message_reference={message_id:replyTo.id,fail_if_not_exists:false};
    const r=await api(`/channels/${chId}/messages`,{method:'POST',headers:JH,body:JSON.stringify(body)});
    if(r.ok){$('msg').value='';$('msg').style.height='auto';replyTo=null;$('rbar').hidden=true;sig='';await loadMsgs();$('msgs').scrollTop=$('msgs').scrollHeight}
    else toast('Gagal kirim: '+await errMsg(r),true);
  }catch(e){toast(e.message,true)}
  $('send').disabled=false;$('msg').focus();
}
$('send').onclick=sendMsg;
$('msg').onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();sendMsg()}};
$('msg').oninput=function(){this.style.height='auto';this.style.height=Math.min(this.scrollHeight,200)+'px'};

/* ===== kick massal ===== */
function filtered(){
  const q=$('q').value.toLowerCase().trim(),role=$('role').value,nr=$('norole').value==='1';
  return members.filter(m=>{
    const u=m.user,name=((m.nick||'')+' '+u.username+' '+(u.global_name||'')).toLowerCase();
    if(q&&!name.includes(q)&&u.id!==q)return false;
    if(role&&!m.roles.includes(role))return false;
    if(nr&&m.roles.length)return false;
    return true;
  });
}
function renderKick(){
  const f=filtered(),L=$('list');L.innerHTML='';
  f.slice(0,500).forEach(m=>{
    const u=m.user,d=el('label','k'+(m._block?' dis':''));
    const cb=el('input');cb.type='checkbox';cb.disabled=!!m._block;cb.checked=selected.has(u.id);
    cb.onchange=()=>{cb.checked?selected.add(u.id):selected.delete(u.id);updKick()};
    const im=el('img');im.src=avatar(u);
    d.append(cb,im,el('div','n',dn(m)+(u.bot?' [BOT]':'')),el('div','s',m._block?'tidak bisa: '+m._block:u.id));
    L.appendChild(d);
  });
  if(f.length>500)L.appendChild(el('div','hint','Menampilkan 500 dari '+f.length+'. Persempit filter, atau pakai "Pilih semua (terfilter)".'));
  updKick();
}
function updKick(){
  $('count').textContent=`${selected.size} dipilih • ${filtered().length} tampil • ${members.length} total`;
  $('go').disabled=running||!selected.size||$('confirm').value.trim()!=='KICK';
}
['q','role','norole'].forEach(i=>$(i).oninput=renderKick);
$('confirm').oninput=updKick;
$('selAll').onclick=()=>{filtered().forEach(m=>{if(!m._block)selected.add(m.user.id)});renderKick()};
$('selNone').onclick=()=>{selected.clear();renderKick()};
const log=(t,c)=>{const d=el('div',c||'',t);$('log').appendChild(d);$('log').scrollTop=1e9};
$('go').onclick=async()=>{
  const ids=[...selected];
  if(!confirm(`Kick ${ids.length} member dari "${guild.name}"? Tidak bisa dibatalkan (mereka bisa join lagi lewat invite).`))return;
  running=true;updKick();$('go').textContent='Berjalan...';
  const delay=Math.max(0,+$('delay').value||0),reason=$('reason').value.trim();
  const headers=reason?{'X-Audit-Log-Reason':encodeURIComponent(reason)}:{};
  let ok=0,fail=0;
  for(let i=0;i<ids.length;i++){
    const m=mmap[ids[i]],nm=m?dn(m):ids[i];
    try{
      const r=await api(`/guilds/${G}/members/${ids[i]}`,{method:'DELETE',headers});
      if(r.ok){ok++;log('✓ '+nm,'ok');members=members.filter(x=>x.user.id!==ids[i]);delete mmap[ids[i]];selected.delete(ids[i])}
      else{fail++;log(`✗ ${nm} (${await errMsg(r)})`,'er')}
    }catch(e){fail++;log('✗ '+nm+' '+e.message,'er')}
    $('prog').style.width=((i+1)/ids.length*100)+'%';
    if(delay)await sleep(delay);
  }
  log(`Selesai. Berhasil ${ok}, gagal ${fail}.`);
  running=false;$('go').textContent='Kick yang dipilih';$('confirm').value='';renderKick();renderMembers();
};
