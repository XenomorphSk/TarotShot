// ==========================================================
// TAROT SHOT — baseado na estrutura de risco do Buckshot Roulette
// ==========================================================

const MAX_VIDA = 4;

const ARCANOS = [
  {
    id: 'bruno', nome: 'Bruno', arcano: 'VII', titulo: 'O Conector',
    imagem: 'assets/Bruno.png', tipo: 'dano',
    poder: 'algemas', poderNome: 'Algemas',
    poderDesc: 'Se atingir o oponente, ele perde a próxima jogada.'
  },
  {
    id: 'leonir', nome: 'Leonir', arcano: 'VII', titulo: 'O Carreteiro',
    imagem: 'assets/Leonir.png', tipo: 'dano',
    poder: 'serra', poderNome: 'Serra',
    poderDesc: 'Dobra o dano causado neste golpe.'
  },
  {
    id: 'nariga', nome: 'Nariga', arcano: 'VII', titulo: 'O Andarilho',
    imagem: 'assets/Nariga.png', tipo: 'dano',
    poder: 'visao', poderNome: 'Visão',
    poderDesc: 'Revela a próxima carta do baralho.'
  },
  {
    id: 'guilherme', nome: 'Guilherme', arcano: 'I', titulo: 'O Mago',
    imagem: 'assets/guilherme.png', tipo: 'dano',
    poder: 'ritual', poderNome: 'Ritual de Sangue',
    poderDesc: 'Se atingir o oponente, quem usou cura 1 de vida.'
  },
  {
    id: 'luis', nome: 'Luis', arcano: 'VII', titulo: 'O Protetor',
    imagem: 'assets/Luis.png', tipo: 'protecao',
    poder: 'escudo', poderNome: 'Guarda',
    poderDesc: 'Concede um escudo: bloqueia o próximo dano recebido.'
  },
  {
    id: 'theo', nome: 'Theo', arcano: 'I', titulo: 'O Sábio',
    imagem: 'assets/Theo.png', tipo: 'protecao',
    poder: 'cura', poderNome: 'Ritual',
    poderDesc: 'Cura 1 ponto de vida de quem usou a carta.'
  },
  {
    id: 'gabriel', nome: 'Gabriel', arcano: '0', titulo: 'O Louco',
    imagem: 'assets/Gabriel.jpeg', tipo: 'protecao',
    poder: 'fuga', poderNome: 'Fuga',
    poderDesc: 'Não importa o alvo: jogue novamente.'
  },
];

// ---------------- estado ----------------
let estado = null;

function estadoInicial() {
  return {
    vida: { player: MAX_VIDA, oponente: MAX_VIDA },
    escudo: { player: 0, oponente: 0 },
    algemado: { player: false, oponente: false },
    baralho: [],
    turno: 'player',
    emAndamento: false,
    travado: false, // trava input durante animações
  };
}

// ---------------- helpers de UI ----------------
const $ = (id) => document.getElementById(id);

function nomeLado(lado) { return lado === 'player' ? 'Você' : 'o oponente'; }
function nomeLadoMaiusc(lado) { return lado === 'player' ? 'Você' : 'O oponente'; }

function log(msg) {
  $('log').innerHTML = msg;
}

function renderVidas() {
  ['player', 'oponente'].forEach((lado) => {
    const cont = $('vidas-' + lado);
    const atual = estado.vida[lado];
    let html = '';
    for (let i = 0; i < MAX_VIDA; i++) {
      html += `<span class="coracao ${i < atual ? '' : 'vazio'}">❤️</span>`;
    }
    cont.innerHTML = html;
  });
}

function piscarVida(lado) {
  const coracoes = $('vidas-' + lado).querySelectorAll('.coracao');
  if (coracoes.length) {
    const alvo = coracoes[Math.max(0, estado.vida[lado])];
    if (alvo) { alvo.classList.add('perdendo'); setTimeout(() => alvo.classList.remove('perdendo'), 500); }
  }
}

function renderStatus() {
  ['player', 'oponente'].forEach((lado) => {
    let html = '';
    if (estado.escudo[lado] > 0) html += `<span title="Escudo">🛡️×${estado.escudo[lado]}</span>`;
    if (estado.algemado[lado]) html += `<span title="Algemado">⛓️</span>`;
    $('status-' + lado).innerHTML = html;
  });
}

function renderComposicao() {
  const dano = estado.baralho.filter(c => c.tipo === 'dano').length;
  const protecao = estado.baralho.length - dano;
  $('qtd-dano').textContent = dano;
  $('qtd-protecao').textContent = protecao;
  $('contagem').textContent = estado.baralho.length;
}

function renderTurno() {
  const el = $('turno-indicador');
  if (!estado.emAndamento) { el.textContent = ''; return; }
  el.className = 'turno-indicador ' + (estado.turno === 'player' ? 'vez-player' : 'vez-oponente');
  el.textContent = estado.turno === 'player' ? '✦ sua vez ✦' : '✦ vez do oponente ✦';
}

function tremerMesa() {
  const mesa = document.querySelector('.mesa');
  mesa.classList.add('tremendo');
  setTimeout(() => mesa.classList.remove('tremendo'), 400);
}

// ---------------- baralho ----------------
function embaralhar(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function carregarRodada(mostrarLog) {
  const embaralhado = embaralhar(ARCANOS);
  estado.baralho = embaralhado.slice(0, 6); // 6 dos 7 arcanos, composição varia a cada rodada
  renderComposicao();
  if (mostrarLog) {
    log('🔄 O baralho recarrega... um novo grupo de arcanos se embaralha.');
  }
}

// ---------------- ações principais ----------------
function iniciarJogo() {
  estado = estadoInicial();
  estado.emAndamento = true;
  carregarRodada(false);
  renderVidas();
  renderStatus();
  renderTurno();
  $('overlay-fim').classList.remove('aberto');
  $('btn-iniciar').style.display = 'none';
  $('acoes').classList.add('mostrar');
  $('mao').classList.add('visivel');
  log('🃏 O ritual começa. Sua vez: escolha um alvo antes de puxar a carta.');
  atualizarBotoes();
}

function atualizarBotoes() {
  const podeJogar = estado.emAndamento && estado.turno === 'player' && !estado.travado;
  $('btn-self').disabled = !podeJogar;
  $('btn-atacar').disabled = !podeJogar;
}

function puxarCarta(user, alvo) {
  if (estado.travado || !estado.emAndamento) return;
  estado.travado = true;
  atualizarBotoes();

  if (estado.baralho.length === 0) carregarRodada(true);

  const carta = estado.baralho.pop();
  renderComposicao();

  // animação da mão puxando (só visual quando é a vez do jogador)
  const mao = $('mao');
  mao.classList.add('puxando');

  setTimeout(() => {
    mao.classList.remove('puxando');
    void mao.offsetWidth;
    mao.classList.add('visivel');
    mostrarCartaRevelada(carta);

    setTimeout(() => {
      const resultado = resolverCarta(user, alvo, carta);
      resultado.mensagens.forEach((m, i) => setTimeout(() => log(m), i * 550));

      const atraso = resultado.mensagens.length * 550 + 500;
      setTimeout(() => finalizarJogada(user, resultado.passaTurno), atraso);
    }, 750);
  }, 550);
}

function mostrarCartaRevelada(carta) {
  const revelada = $('revelada');
  const carta3d = $('carta3d');
  carta3d.classList.remove('virada');
  revelada.className = 'revelada mostrar tipo-' + carta.tipo;

  $('img-revelada').src = carta.imagem;
  $('img-revelada').alt = carta.nome;
  $('poder-nome').textContent = `${carta.arcano} — ${carta.titulo} · ${carta.poderNome}`;
  $('poder-desc').textContent = carta.poderDesc;

  void carta3d.offsetWidth;
  setTimeout(() => carta3d.classList.add('virada'), 30);
}

// resolve o efeito da carta. user = quem jogou o turno; alvo = quem recebe.
function resolverCarta(user, alvo, carta) {
  const mensagens = [];
  let passaTurno = true;

  function aplicarDano(lado, qtd) {
    if (estado.escudo[lado] > 0) {
      estado.escudo[lado]--;
      mensagens.push(`🛡️ O escudo de ${nomeLado(lado)} bloqueou o golpe!`);
      renderStatus();
      return false;
    }
    estado.vida[lado] = Math.max(0, estado.vida[lado] - qtd);
    piscarVida(lado);
    tremerMesa();
    renderVidas();
    return true;
  }

  if (carta.tipo === 'dano') {
    const dmg = carta.poder === 'serra' ? 2 : 1;
    mensagens.push(
      alvo === user
        ? `💀 ${carta.nome} feriu ${alvo === 'player' ? 'você' : 'o oponente'}! (${carta.poderNome})`
        : `⚔️ ${carta.nome} atacou ${nomeLado(alvo)}! (${carta.poderNome})`
    );
    const houveDano = aplicarDano(alvo, dmg);

    if (carta.poder === 'algemas' && alvo !== user && houveDano) {
      estado.algemado[alvo] = true;
      mensagens.push(`⛓️ ${nomeLadoMaiusc(alvo)} foi algemado e perderá a próxima jogada!`);
    }
    if (carta.poder === 'ritual' && alvo !== user && houveDano) {
      estado.vida[user] = Math.min(MAX_VIDA, estado.vida[user] + 1);
      mensagens.push(`🩸 ${nomeLadoMaiusc(user)} absorveu 1 vida no ritual de sangue!`);
    }
    if (carta.poder === 'visao') {
      const proxima = estado.baralho[estado.baralho.length - 1];
      mensagens.push(proxima
        ? `👁️ Visão: a próxima carta será ${proxima.nome} (${proxima.tipo === 'dano' ? 'Dano' : 'Proteção'}).`
        : `👁️ Visão: o baralho está vazio — a próxima rodada recarrega o destino.`);
    }
    passaTurno = true; // dano sempre passa o turno, seja em si ou no oponente
  } else {
    // protecao
    if (carta.poder === 'escudo') {
      estado.escudo[alvo] = (estado.escudo[alvo] || 0) + 1;
      renderStatus();
      mensagens.push(`🛡️ ${carta.nome} concedeu um escudo a ${nomeLado(alvo)}!`);
    } else if (carta.poder === 'cura') {
      estado.vida[user] = Math.min(MAX_VIDA, estado.vida[user] + 1);
      renderVidas();
      mensagens.push(`✨ ${carta.nome} curou 1 ponto de vida de ${nomeLado(user)}!`);
    } else if (carta.poder === 'fuga') {
      mensagens.push(`🌀 ${carta.nome} abriu um novo caminho — jogada extra garantida!`);
    } else {
      mensagens.push(
        alvo === user
          ? `🛡️ ${carta.nome} protegeu ${nomeLado(user)}.`
          : `✨ ${carta.nome} não fez efeito em ${nomeLado(alvo)}...`
      );
    }

    if (carta.poder === 'fuga') {
      passaTurno = false;
    } else {
      passaTurno = !(alvo === user); // proteção em si mesmo = joga de novo
    }
  }

  return { passaTurno, mensagens };
}

function finalizarJogada(user, passaTurno) {
  // checa vitória/derrota
  if (estado.vida.player <= 0 || estado.vida.oponente <= 0) {
    return finalizarJogo();
  }

  if (estado.baralho.length === 0) {
    setTimeout(() => carregarRodada(true), 300);
  }

  estado.travado = false;

  if (!passaTurno) {
    // mesmo jogador continua
    proximoTurno(user);
    return;
  }

  const outro = user === 'player' ? 'oponente' : 'player';
  if (estado.algemado[outro]) {
    estado.algemado[outro] = false;
    renderStatus();
    setTimeout(() => log(`⛓️ ${nomeLadoMaiusc(outro)} estava algemado e perdeu a vez!`), 200);
    setTimeout(() => proximoTurno(user), 900);
  } else {
    proximoTurno(outro);
  }
}

function proximoTurno(quem) {
  estado.turno = quem;
  renderTurno();
  atualizarBotoes();
  if (quem === 'oponente' && estado.emAndamento) {
    setTimeout(turnoOponente, 1100);
  }
}

function turnoOponente() {
  if (!estado.emAndamento || estado.travado) return;
  const restantesDano = estado.baralho.length
    ? estado.baralho.filter(c => c.tipo === 'dano').length
    : ARCANOS.filter(c => c.tipo === 'dano').length;
  const restantesTotal = estado.baralho.length || ARCANOS.length;
  const restantesProtecao = restantesTotal - restantesDano;

  // heurística: se há mais proteção que dano restante, é "seguro" mirar em si mesmo
  let alvo = restantesProtecao > restantesDano ? 'oponente' : 'player';
  if (Math.random() < 0.18) alvo = alvo === 'player' ? 'oponente' : 'player'; // um pouco de imprevisibilidade

  log(`🤖 O oponente ${alvo === 'oponente' ? 'aponta para si mesmo' : 'mira em você'}...`);
  setTimeout(() => puxarCarta('oponente', alvo), 700);
}

function finalizarJogo() {
  estado.emAndamento = false;
  atualizarBotoes();
  const venceu = estado.vida.oponente <= 0 && estado.vida.player > 0;
  const overlay = $('overlay-fim');
  const conteudo = overlay.querySelector('.fim-conteudo');
  conteudo.className = 'fim-conteudo ' + (venceu ? 'vitoria' : 'derrota');
  $('fim-titulo').textContent = venceu ? '🎉 VOCÊ VENCEU' : '💀 VOCÊ CAIU';
  $('fim-texto').textContent = venceu
    ? 'O tarô estava do seu lado. Os arcanos se curvam diante de você.'
    : 'O tarô se voltou contra você. Os arcanos exigem uma nova tentativa.';
  overlay.classList.add('aberto');
  $('acoes').classList.remove('mostrar');
}

function resetarJogo() {
  $('overlay-fim').classList.remove('aberto');
  $('btn-iniciar').style.display = 'inline-block';
  $('acoes').classList.remove('mostrar');
  $('mao').classList.remove('visivel');
  $('revelada').classList.remove('mostrar');
  $('turno-indicador').textContent = '';
  $('qtd-dano').textContent = '0';
  $('qtd-protecao').textContent = '0';
  $('contagem').textContent = '0';
  $('status-player').innerHTML = '';
  $('status-oponente').innerHTML = '';
  estado = estadoInicial();
  renderVidas();
  log('🎮 Sete arcanos. Um baralho. Escolha sua sorte — clique em "Iniciar Jogo".');
}

// ---------------- modal de regras ----------------
function montarListaArcanos() {
  const cont = $('lista-arcanos');
  cont.innerHTML = ARCANOS.map(c => `
    <div class="arcano-item ${c.tipo}">
      <img src="${c.imagem}" alt="${c.nome}">
      <div class="info">
        <b>${c.arcano} — ${c.nome}, ${c.titulo}</b>
        <span>${c.tipo === 'dano' ? '🩸 Dano' : '🛡️ Proteção'} · <b>${c.poderNome}</b>: ${c.poderDesc}</span>
      </div>
    </div>
  `).join('');
}

// ---------------- partículas de fundo ----------------
function criarParticulas() {
  const cont = $('particulas');
  const n = 26;
  for (let i = 0; i < n; i++) {
    const p = document.createElement('div');
    p.className = 'particula';
    p.style.left = Math.random() * 100 + '%';
    p.style.animationDuration = (10 + Math.random() * 14) + 's';
    p.style.animationDelay = (Math.random() * 14) + 's';
    cont.appendChild(p);
  }
}

// ---------------- init ----------------
document.addEventListener('DOMContentLoaded', () => {
  estado = estadoInicial();
  renderVidas();
  criarParticulas();
  montarListaArcanos();

  $('btn-iniciar').addEventListener('click', iniciarJogo);
  $('btn-self').addEventListener('click', () => puxarCarta('player', 'player'));
  $('btn-atacar').addEventListener('click', () => puxarCarta('player', 'oponente'));
  $('btn-jogar-de-novo').addEventListener('click', () => { resetarJogo(); iniciarJogo(); });

  $('btn-regras').addEventListener('click', () => $('modal-regras').classList.add('aberto'));
  $('fechar-regras').addEventListener('click', () => $('modal-regras').classList.remove('aberto'));
  $('modal-regras').addEventListener('click', (e) => {
    if (e.target.id === 'modal-regras') $('modal-regras').classList.remove('aberto');
  });
});
