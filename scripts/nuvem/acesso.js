
/* Acesso e usuários · versão nuvem (substitui o script de usuários locais do portal).
   O login é feito pelo carregador (scripts/nuvem/carregador.js); aqui o portal
   recebe o usuário já autenticado e a aba "Acesso Master" fala com o servidor. */
(()=>{'use strict';
const N=window.RFNuvem;
const MODN={nfd:'Devolução a fornecedores',cli:'Devolução de clientes',ag:'Agendamento de Recebimento',rh:'Gestão de Pessoas',emb1:'Embalagens · Isopor',emb2:'Embalagens · Caixa',emb3:'Embalagens · Fita/Etiqueta',pul:'Estoque e Pulmão',col:'Coletor',dev:'Conferência de devolução'},ALL=Object.keys(MODN);
const modsOf=u=>u.perfil==='master'?ALL:[...new Set((u.modulos||[]).flatMap(m=>m==='emb'?['emb1','emb2','emb3']:[m]))].filter(m=>ALL.includes(m));
const modName=m=>{try{if(/^emb[1-3]$/.test(m)&&window.RF&&window.RF.emb)return 'Embalagens · '+window.RF.emb.names()[Number(m[3])-1];}catch(e){}return MODN[m];};
const $=id=>document.getElementById(id);
const node=(t,x,c)=>{const e=document.createElement(t);if(x!==undefined)e.textContent=x;if(c)e.className=c;return e;};
const norm=s=>String(s??'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().trim();
const dstr=s=>s?new Date(s).toLocaleDateString('pt-BR'):'—';
let toastTimer;function toast(m,err=false){const t=$('toast');if(!t){alert(m);return;}t.textContent=m;t.className=err?'error':'';t.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.hidden=true,err?9000:4500);}
const doServidor=p=>({id:p.user_id,nome:p.nome,login:p.login,perfil:p.perfil,modulos:p.modulos||[],ativo:p.ativo,createdAt:p.criado_em});

let users=[],me=doServidor(N.perfil),editing=null,ocupado=false;
async function chamar(acao,dados){
 if(ocupado)return null;ocupado=true;document.body.style.cursor='progress';
 try{return await N.usuarios(acao,dados);}
 catch(e){toast(e.message||'Não foi possível falar com o servidor.',true);return null;}
 finally{ocupado=false;document.body.style.cursor='';}
}
async function load(){const r=await chamar('listar');if(r&&Array.isArray(r.usuarios)){users=r.usuarios.map(doServidor);const eu=users.find(u=>u.id===me.id);if(eu)me=eu;}return !!r;}
const activeMasters=list=>list.filter(u=>u.perfil==='master'&&u.ativo);

/* ---------- Sessão ---------- */
function lockAll(on){['home'].forEach(id=>{const e=$(id);if(e)e.inert=on;});document.querySelector('aside').inert=on||!document.body.dataset.mod;document.querySelector('.workspace').inert=on||!document.body.dataset.mod;}
function logout(){N.sair();}
function applyUser(){
 $('auth').hidden=true;lockAll(false);
 const isM=me.perfil==='master';
 $('user-chip').hidden=false;$('user-name').textContent=me.nome;$('user-role').textContent=isM?'Master':'Operador';
 $('go-master').hidden=!isM;$('home-master').hidden=!isM;
 $('home-user').textContent='Conectado como '+me.nome+(isM?' · Master':'');
 window.RF=window.RF||{};window.RF.user={nome:me.nome,login:me.login,perfil:me.perfil};document.body.dataset.role=me.perfil;
 let any=false;document.querySelectorAll('[data-choose]').forEach(b=>{const ok=modsOf(me).includes(b.dataset.choose);b.hidden=!ok;if(ok)any=true;});
 $('home-none').hidden=any;layoutHome();
 if(document.body.dataset.mod&&!modsOf(me).includes(document.body.dataset.mod))$('go-home').click();
}
$('logout').addEventListener('click',logout);$('home-logout').addEventListener('click',logout);

/* ---------- Aba Acesso Master ---------- */
async function openMaster(){
 if(!me||me.perfil!=='master')return;
 if(!document.body.dataset.mod){const first=document.querySelector('[data-choose]:not([hidden])');if(first)first.click();}
 document.querySelectorAll('.page').forEach(s=>s.hidden=s.id!=='master');
 document.querySelectorAll('nav button').forEach(b=>{b.classList.remove('active');b.removeAttribute('aria-current');});
 $('go-master').classList.add('active');
 resetForm();$('mu-table').replaceChildren(node('p','Carregando usuários…','muted'));window.scrollTo(0,0);
 if(await load())renderUsers();
}
$('go-master').addEventListener('click',openMaster);$('home-master').addEventListener('click',openMaster);
document.querySelectorAll('nav button').forEach(b=>b.addEventListener('click',()=>$('go-master').classList.remove('active')));

function syncPerfil(){const m=$('mu-perfil').value==='master';ALL.map(x=>'mu-'+x).forEach(id=>{$(id).disabled=m;if(m)$(id).checked=true;});}
$('mu-perfil').addEventListener('change',syncPerfil);
function resetForm(){editing=null;$('mu-form').reset();ALL.forEach(x=>$('mu-'+x).checked=true);syncPerfil();$('mu-title').textContent='Cadastrar novo usuário';$('mu-save').textContent='Cadastrar usuário';$('mu-cancel').hidden=true;$('mu-pass-wrap').hidden=false;$('mu-pass').required=true;$('mu-user').disabled=false;}
$('mu-cancel').addEventListener('click',resetForm);
function startEdit(id){const u=users.find(x=>x.id===id);if(!u)return;editing=id;
 $('mu-nome').value=u.nome;$('mu-user').value=u.login;$('mu-user').disabled=true;$('mu-perfil').value=u.perfil;ALL.forEach(x=>$('mu-'+x).checked=modsOf(u).includes(x));syncPerfil();
 $('mu-pass-wrap').hidden=true;$('mu-pass').required=false;$('mu-title').textContent='Editar usuário · '+u.login;$('mu-save').textContent='Salvar alterações';$('mu-cancel').hidden=false;$('mu-form').scrollIntoView({block:'start'});}

$('mu-form').addEventListener('submit',async e=>{e.preventDefault();
 const nome=$('mu-nome').value.trim(),login=norm($('mu-user').value),perfil=$('mu-perfil').value,pw=$('mu-pass').value;
 const modulos=perfil==='master'?ALL:ALL.filter(m=>$('mu-'+m).checked);
 if(!nome){toast('Informe o nome.',true);return;}
 if(!modulos.length){toast('Marque pelo menos um módulo para este usuário.',true);return;}
 const was=!!editing;let r;
 if(editing){
  if(editing===me.id&&perfil!=='master'){toast('Você não pode retirar o seu próprio acesso master.',true);return;}
  r=await chamar('editar',{id:editing,nome,perfil,modulos});
 }else{
  if(!/^[a-z0-9._-]{3,40}$/.test(login)){toast('Usuário: 3 a 40 caracteres, só letras, números, ponto, hífen ou sublinhado.',true);return;}
  if(pw.length<8){toast('A senha precisa ter pelo menos 8 caracteres.',true);return;}
  r=await chamar('criar',{nome,login,senha:pw,perfil,modulos});
 }
 if(!r)return;
 await load();if(was&&editing===me.id)applyUser();resetForm();renderUsers();toast(was?'Usuário atualizado.':'Usuário cadastrado.');
});

async function toggle(id){const u=users.find(x=>x.id===id);if(!u)return;
 if(u.id===me.id){toast('Você não pode desativar o seu próprio usuário.',true);return;}
 if(await chamar('ativo',{id,ativo:!u.ativo})){await load();renderUsers();toast(u.ativo?'Usuário desativado.':'Usuário reativado.');}}
async function resetPw(id){const u=users.find(x=>x.id===id);if(!u)return;
 const pw=prompt('Nova senha para '+u.nome+' (mínimo 8 caracteres):');if(pw===null)return;
 if(pw.length<8){toast('A senha precisa ter pelo menos 8 caracteres.',true);return;}
 if(await chamar('senha',{id,senha:pw}))toast('Senha de '+u.nome+' redefinida.');}
async function remove(id){const u=users.find(x=>x.id===id);if(!u)return;
 if(u.id===me.id){toast('Você não pode excluir o seu próprio usuário.',true);return;}
 if(!confirm('Excluir o usuário "'+u.nome+'" ('+u.login+')? Esta ação não pode ser desfeita.'))return;
 if(await chamar('excluir',{id})){if(editing===id)resetForm();await load();renderUsers();toast('Usuário excluído.');}}

function metric(l,v,cls){const d=node('div',undefined,'metric'+(cls?' '+cls:''));d.append(node('small',l),node('strong',v));return d;}
function renderUsers(){
 const act=users.filter(u=>u.ativo);
 $('mu-metrics').replaceChildren(metric('Usuários cadastrados',String(users.length)),metric('Ativos',String(act.length)),metric('Masters ativos',String(activeMasters(users).length),'orange'));
 const box=$('mu-table');box.replaceChildren();
 if(!users.length){box.append(node('p','Nenhum usuário cadastrado.','muted'));return;}
 const wrap=node('div',undefined,'table-scroll'),t=node('table'),h=node('tr');
 ['Nome','Usuário','Perfil','Módulos','Situação','Criado em','Ações'].forEach(x=>{const th=node('th',x);th.scope='col';h.append(th);});
 const th=node('thead');th.append(h);t.append(th);const tb=node('tbody');
 [...users].sort((a,b)=>(b.ativo-a.ativo)||(a.perfil===b.perfil?0:a.perfil==='master'?-1:1)||a.nome.localeCompare(b.nome,'pt-BR')).forEach(u=>{
  const tr=node('tr');tr.append(node('td',u.nome+(u.id===me.id?' (você)':'')),node('td',u.login));
  const pd=node('td'),pb=node('span',u.perfil==='master'?'Master':'Operador','badge'+(u.perfil==='master'?' master':' operador'));pd.append(pb);tr.append(pd);
  tr.append(node('td',modsOf(u).map(modName).join(' · ')));
  const sd=node('td'),sb=node('span',u.ativo?'Ativo':'Desativado','badge'+(u.ativo?' authorized':' off'));sd.append(sb);tr.append(sd);
  tr.append(node('td',dstr(u.createdAt)));
  const ac=node('td'),box2=node('div',undefined,'actions'),b=(l,fn,cls)=>{const x=node('button',l,cls);x.type='button';x.addEventListener('click',fn);box2.append(x);};
  b('Editar',()=>startEdit(u.id));b('Nova senha',()=>resetPw(u.id));
  if(u.id!==me.id){b(u.ativo?'Desativar':'Reativar',()=>toggle(u.id));b('Excluir',()=>remove(u.id),'delete');}
  ac.append(box2);tr.append(ac);tb.append(tr);});
 t.append(tb);wrap.append(t);box.append(wrap);
}

document.querySelectorAll('#master [data-show], #auth-setup [data-show]').forEach(c=>c.addEventListener('change',()=>c.dataset.show.split(',').forEach(id=>{$(id).type=c.checked?'text':'password';})));
/* ---------- Tela inicial dinâmica: cartões do mesmo tamanho para qualquer quantidade de módulos ---------- */
function layoutHome(){const box=document.querySelector('#home .choices');if(!box)return;
 const vis=[...box.querySelectorAll('.choice')].filter(b=>!b.hidden),n=vis.length;if(!n)return;
 const w=window.innerWidth,max=w<760?1:w<1100?2:w<1300?3:4;
 const cols=n<=max?n:Math.ceil(n/Math.ceil(n/max));
 box.style.setProperty('--cols',String(cols));box.style.maxWidth=w<760?'':(cols*370+(cols-1)*20)+'px';
 vis.forEach(b=>b.style.minHeight='');if($('home').hidden||w<760)return;
 const h=Math.max(...vis.map(b=>b.offsetHeight));vis.forEach(b=>b.style.minHeight=h+'px');}
window.addEventListener('resize',layoutHome);
new MutationObserver(()=>layoutHome()).observe($('home'),{attributes:true,attributeFilter:['hidden']});
window.RF=window.RF||{};window.RF.layoutHome=layoutHome;
/* ---------- Início ---------- */
applyUser();
})();
