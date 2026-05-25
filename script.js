const SUPABASE_URL = "https://jqmmquoztupdhevqtvgl.supabase.co";
const SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImpxbW1xdW96dHVwZGhldnF0dmdsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzk3MTg3MzksImV4cCI6MjA5NTI5NDczOX0.mjq_i211kBitv1oSF2IbpUc5BiuCUrrKF6SphRTZD8U";

const client = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

let tarefas = [];
let atalho = "todos";
let alertasLocais = new Set();

const hojeISO = () => new Date().toISOString().slice(0,10);
const normalizar = texto => (texto || "").toString().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

async function entrar(){
  const email = document.getElementById('email').value.trim();
  const senha = document.getElementById('senha').value.trim();
  const msg = document.getElementById('loginMsg');
  msg.textContent = 'Entrando...';
  const { error } = await client.auth.signInWithPassword({ email, password: senha });
  if(error){ msg.textContent = 'Login inválido. Confira e-mail e senha.'; return; }
  msg.textContent = '';
  iniciar();
}

async function sair(){
  await client.auth.signOut();
  location.reload();
}

async function verificarLogin(){
  const { data } = await client.auth.getSession();
  if(data.session) iniciar();
}

function iniciar(){
  document.getElementById('loginScreen').classList.add('hidden');
  document.getElementById('appScreen').classList.remove('hidden');
  carregar();
}

function abrirModal(item=null){
  document.getElementById('modal').classList.remove('hidden');
  document.getElementById('modalTitulo').textContent = item ? 'Editar tarefa' : 'Nova tarefa';
  document.getElementById('tarefaId').value = item?.id || '';
  document.getElementById('titulo').value = item?.titulo || '';
  document.getElementById('obs').value = item?.observacao || '';
  document.getElementById('data').value = item?.data_tarefa || '';
  document.getElementById('hora').value = item?.hora_tarefa ? item.hora_tarefa.slice(0,5) : '';
  document.getElementById('prioridade').value = item?.prioridade || 'importante';
  document.getElementById('status').value = item?.status || 'pendente';
  document.getElementById('alerta').checked = !!item?.lembrete_ativo;
  document.getElementById('arquivo').value = '';
}

function fecharModal(){ document.getElementById('modal').classList.add('hidden'); }

async function salvar(){
  const btn = document.getElementById('btnSalvar');
  btn.disabled = true;
  btn.textContent = 'Salvando...';
  const id = document.getElementById('tarefaId').value;
  const payload = {
    titulo: document.getElementById('titulo').value.trim(),
    observacao: document.getElementById('obs').value.trim(),
    data_tarefa: document.getElementById('data').value || null,
    hora_tarefa: document.getElementById('hora').value || null,
    prioridade: document.getElementById('prioridade').value,
    status: document.getElementById('status').value,
    lembrete_ativo: document.getElementById('alerta').checked
  };
  if(!payload.titulo){ alert('Digite o que você precisa fazer.'); btn.disabled=false; btn.textContent='Salvar'; return; }
  try{
    let tarefaId = id;
    if(id){
      const { error } = await client.from('tarefas').update(payload).eq('id', id);
      if(error) throw error;
    }else{
      const { data, error } = await client.from('tarefas').insert([payload]).select().single();
      if(error) throw error;
      tarefaId = data.id;
    }
    const arquivo = document.getElementById('arquivo').files[0];
    if(arquivo) await enviarAnexo(tarefaId, arquivo);
    fecharModal();
    carregar();
  }catch(error){
    console.error(error);
    alert('Erro ao salvar. Confira Supabase, permissões e login.');
  }finally{
    btn.disabled = false;
    btn.textContent = 'Salvar';
  }
}

async function enviarAnexo(tarefaId, arquivo){
  const nomeSeguro = arquivo.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const caminho = `${tarefaId}/${Date.now()}-${nomeSeguro}`;
  const { error: upError } = await client.storage.from('anexos').upload(caminho, arquivo, {upsert:true});
  if(upError){ console.error(upError); alert('A tarefa foi salva, mas o anexo não subiu.'); return; }
  const { data } = client.storage.from('anexos').getPublicUrl(caminho);
  const { error } = await client.from('anexos_tarefa').insert([{ tarefa_id:tarefaId, nome_arquivo:arquivo.name, caminho, url_publica:data.publicUrl }]);
  if(error) console.error(error);
}

async function carregar(){
  const { data, error } = await client.from('tarefas').select('*, anexos_tarefa(*)').order('criado_em', {ascending:false});
  if(error){ console.error(error); alert('Erro ao carregar tarefas.'); return; }
  tarefas = data || [];
  renderizar();
}

function ehHoje(t){ return t.data_tarefa === hojeISO() && t.status !== 'concluido'; }
function estaAtrasada(t){ return t.data_tarefa && t.data_tarefa < hojeISO() && t.status !== 'concluido'; }
function temAlerta(t){ return t.lembrete_ativo && t.data_tarefa && t.hora_tarefa && t.status !== 'concluido'; }

function aplicarAtalho(tipo, btn){
  atalho = tipo;
  document.querySelectorAll('.chip').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  renderizar();
}

function passaFiltros(t){
  const busca = normalizar(document.getElementById('busca').value);
  const prioridade = document.getElementById('filtroPrioridade').value;
  const status = document.getElementById('filtroStatus').value;
  const texto = normalizar(`${t.titulo} ${t.observacao}`);
  if(busca && !texto.includes(busca)) return false;
  if(prioridade && t.prioridade !== prioridade) return false;
  if(status && t.status !== status) return false;
  if(atalho === 'hoje' && !ehHoje(t)) return false;
  if(atalho === 'urgente' && t.prioridade !== 'urgente') return false;
  if(atalho === 'atrasada' && !estaAtrasada(t)) return false;
  if(atalho === 'alerta' && !temAlerta(t)) return false;
  if(atalho === 'concluido' && t.status !== 'concluido') return false;
  return true;
}

function renderizar(){
  const lista = document.getElementById('lista');
  lista.innerHTML = '';
  const hoje = tarefas.filter(ehHoje).length;
  const urgentes = tarefas.filter(t => t.prioridade === 'urgente' && t.status !== 'concluido').length;
  const atrasadas = tarefas.filter(estaAtrasada).length;
  const concluidas = tarefas.filter(t => t.status === 'concluido').length;
  document.getElementById('hoje').innerText = hoje;
  document.getElementById('urgentes').innerText = urgentes;
  document.getElementById('atrasadas').innerText = atrasadas;
  document.getElementById('concluidas').innerText = concluidas;
  const box = document.getElementById('alertBox');
  if(hoje || atrasadas){ box.classList.remove('hidden'); box.innerHTML = `⚠️ Você tem <strong>${hoje}</strong> tarefa(s) para hoje e <strong>${atrasadas}</strong> atrasada(s).`; }
  else box.classList.add('hidden');
  const filtradas = tarefas.filter(passaFiltros).sort((a,b)=>{
    if(estaAtrasada(a) !== estaAtrasada(b)) return estaAtrasada(a) ? -1 : 1;
    if(ehHoje(a) !== ehHoje(b)) return ehHoje(a) ? -1 : 1;
    const pa = a.prioridade === 'urgente' ? 0 : a.prioridade === 'importante' ? 1 : 2;
    const pb = b.prioridade === 'urgente' ? 0 : b.prioridade === 'importante' ? 1 : 2;
    return pa - pb;
  });
  if(!filtradas.length){ lista.innerHTML = '<div class="empty">Nenhuma tarefa encontrada.</div>'; return; }
  filtradas.forEach(t => {
    const div = document.createElement('div');
    div.className = `task ${estaAtrasada(t) ? 'atrasada' : ''} ${ehHoje(t) ? 'hoje' : ''}`;
    const anexos = t.anexos_tarefa || [];
    div.innerHTML = `
      <div class="task-top">
        <div>
          <h2>${t.titulo}</h2>
          <p>${t.observacao || ''}</p>
        </div>
        <div class="task-actions">
          <button class="btn-ghost" onclick='abrirModal(${JSON.stringify(t).replaceAll("'", "&#39;")})'>Editar</button>
          <button onclick="concluir(${t.id})">Finalizar</button>
          <button class="btn-ghost" onclick="excluirTarefa(${t.id})">Excluir</button>
        </div>
      </div>
      <div class="tags">
        ${estaAtrasada(t) ? '<span class="tag urgente">🚨 ATRASADA</span>' : ''}
        ${ehHoje(t) ? '<span class="tag importante">⚠️ HOJE</span>' : ''}
        <span class="tag ${t.prioridade}">${rotuloPrioridade(t.prioridade)}</span>
        <span class="tag ${t.status === 'concluido' ? 'ok' : ''}">${rotuloStatus(t.status)}</span>
        <span class="tag">📅 ${formatarData(t.data_tarefa)}</span>
        <span class="tag">⏰ ${t.hora_tarefa ? t.hora_tarefa.slice(0,5) : 'sem hora'}</span>
        ${t.lembrete_ativo ? '<span class="tag">🔔 alerta</span>' : ''}
      </div>
      ${anexos.length ? `<div class="tags">${anexos.map(a => `<a class="tag" target="_blank" href="${a.url_publica}">📎 ${a.nome_arquivo}</a>`).join('')}</div>` : ''}
    `;
    lista.appendChild(div);
  });
}

function rotuloPrioridade(p){ return p === 'urgente' ? '🔴 Urgente' : p === 'importante' ? '🟡 Importante' : '🔵 Depois'; }
function rotuloStatus(s){ return s === 'concluido' ? 'Concluído' : s === 'andamento' ? 'Em andamento' : 'Pendente'; }
function formatarData(d){ if(!d) return 'sem data'; const [a,m,di] = d.split('-'); return `${di}/${m}/${a}`; }

async function concluir(id){ await client.from('tarefas').update({status:'concluido'}).eq('id', id); carregar(); }
async function excluirTarefa(id){ if(!confirm('Deseja excluir esta tarefa?')) return; await client.from('tarefas').delete().eq('id', id); carregar(); }

function pedirPermissao(){ if('Notification' in window) Notification.requestPermission().then(()=>alert('Notificações configuradas.')); else alert('Navegador sem suporte.'); }
function tocarSom(){ try{ const ctx = new (window.AudioContext || window.webkitAudioContext)(); const osc = ctx.createOscillator(); const gain = ctx.createGain(); osc.connect(gain); gain.connect(ctx.destination); osc.frequency.value = 880; gain.gain.value = .08; osc.start(); setTimeout(()=>{osc.stop(); ctx.close();}, 350); }catch(e){} }
function fecharToast(){ document.getElementById('toast').classList.add('hidden'); }

async function verificarAlertas(){
  const dataHoje = hojeISO();
  const horaAtual = new Date().toTimeString().slice(0,5);
  for(const t of tarefas){
    if(t.lembrete_ativo && !t.alerta_disparado && !alertasLocais.has(t.id) && t.data_tarefa === dataHoje && t.hora_tarefa && t.hora_tarefa.slice(0,5) <= horaAtual && t.status !== 'concluido'){
      alertasLocais.add(t.id);
      tocarSom();
      document.getElementById('toastTexto').innerText = t.titulo;
      document.getElementById('toast').classList.remove('hidden');
      if('Notification' in window && Notification.permission === 'granted') new Notification('🔔 Lembrete André', { body: t.titulo });
      await client.from('tarefas').update({alerta_disparado:true}).eq('id', t.id);
    }
  }
}

verificarLogin();
setInterval(()=>{ if(!document.getElementById('appScreen').classList.contains('hidden')) verificarAlertas(); }, 30000);
