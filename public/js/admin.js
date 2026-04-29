
// CONTROLO DE SESSÃO

const utilizador = JSON.parse(localStorage.getItem('utilizador'));

if (!utilizador || utilizador.tipo !== 'admin') {
  window.location.href = 'login.html';
}

// Mensagem de boas-vindas
document.getElementById('boasVindas').textContent =
  'Bem-vindo, ' + utilizador.nome;

// Logout
function logout() {
  localStorage.removeItem('utilizador');
  window.location.href = 'login.html';
}


//  CORES DOS ESTADOS (IMPORTANTE)

const CORES = {
  registada: '#4da3ff',     // cinzento
  disponivel: '#ff5c5c',    // azul claro
  levantada: '#ffa94d',     // verde claro
  entregue: '#ffd43b'       // roxo claro
};


// CLASSE CSS PARA ESTADO

function classeEstado(estado) {
  if (estado === 'Registada') return 'status status-registada';
  if (estado === 'Disponível para levantamento') return 'status status-disponivel';
  if (estado === 'Levantada') return 'status status-levantada';
  if (estado === 'Entregue') return 'status status-entregue';
  return 'status';
}


//  VARIÁVEIS GLOBAIS

let todasEncomendas = [];
let grafico = null;
let graficoCircular = null;
let graficoAluno = null;


//  ESTATÍSTICAS

function atualizarEstatisticas(encomendas) {
  document.getElementById('totalEncomendas').textContent = encomendas.length;

  document.getElementById('totalRegistadas').textContent =
    encomendas.filter(e => e.estado === 'Registada').length;

  document.getElementById('totalDisponiveis').textContent =
    encomendas.filter(e => e.estado === 'Disponível para levantamento').length;

  document.getElementById('totalLevantadas').textContent =
    encomendas.filter(e => e.estado === 'Levantada').length;

  document.getElementById('totalEntregues').textContent =
    encomendas.filter(e => e.estado === 'Entregue').length;
}


//  GRÁFICO DE BARRAS

function atualizarGrafico(encomendas) {
  const registadas = encomendas.filter(e => e.estado === 'Registada').length;
  const disponiveis = encomendas.filter(e => e.estado === 'Disponível para levantamento').length;
  const levantadas = encomendas.filter(e => e.estado === 'Levantada').length;
  const entregues = encomendas.filter(e => e.estado === 'Entregue').length;

  const ctx = document.getElementById('graficoEstados').getContext('2d');

  if (grafico) grafico.destroy();

  grafico = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: ['Registadas', 'Disponíveis', 'Levantadas', 'Entregues'],
      datasets: [{
        label: 'Número de encomendas',
        data: [registadas, disponiveis, levantadas, entregues],

        //  CORES CERTAS
        backgroundColor: [
          CORES.registada,
          CORES.disponivel,
          CORES.levantada,
          CORES.entregue
        ],

       backgroundColor: [
  '#4da3ff', // Registada (azul)
  '#ff5c5c', // Disponível (vermelho)
  '#ffa94d', // Levantada (laranja)
  '#ffd43b'  // Entregue (amarelo)
],
borderWidth: 1
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false
    }
  });
}


//  GRÁFICO CIRCULAR

function atualizarGraficoCircular(encomendas) {
  const registadas = encomendas.filter(e => e.estado === 'Registada').length;
  const disponiveis = encomendas.filter(e => e.estado === 'Disponível para levantamento').length;
  const levantadas = encomendas.filter(e => e.estado === 'Levantada').length;
  const entregues = encomendas.filter(e => e.estado === 'Entregue').length;

  const ctx = document.getElementById('graficoCircularEstados').getContext('2d');

  if (graficoCircular) graficoCircular.destroy();

  graficoCircular = new Chart(ctx, {
    type: 'pie',
    data: {
      labels: ['Registadas', 'Disponíveis', 'Levantadas', 'Entregues'],
      datasets: [{
        data: [registadas, disponiveis, levantadas, entregues],

        //  CORES CERTAS
        backgroundColor: [
  '#4da3ff', // Registada (azul)
  '#ff5c5c', // Disponível (vermelho)
  '#ffa94d', // Levantada (laranja)
  '#ffd43b'  // Entregue (amarelo)
],
borderWidth: 1
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false
    }
  });
}


//  LISTA DE ENCOMENDAS

function renderizarLista(encomendas) {
  const lista = document.getElementById('lista');
  lista.innerHTML = '';

  if (encomendas.length === 0) {
    lista.innerHTML = '<li class="list-item">Nenhuma encomenda encontrada.</li>';
    return;
  }

  encomendas.forEach((e) => {
    const item = document.createElement('li');
    item.className = 'list-item';

    item.innerHTML = `
      <strong>${e.descricao}</strong><br>
      Aluno: ${e.aluno}<br>
      <span class="${classeEstado(e.estado)}">${e.estado}</span>

      <div class="meta">
        Entrada: ${e.data_rececao || '-'}
      </div>

      ${e.qr ? `<img class="qr-img" src="${e.qr}">` : ''}

      <div class="actions">
        <button onclick="mudarEstado(${e.id}, 'Disponível para levantamento')">Disponível</button>
        <button onclick="mudarEstado(${e.id}, 'Levantada')">Levantada</button>
        <button onclick="mudarEstado(${e.id}, 'Entregue')">Entregue</button>
        <button onclick="apagarEncomenda(${e.id})">Apagar</button>
      </div>
    `;

    lista.appendChild(item);
  });
}


//  CARREGAR ENCOMENDAS
async function carregarEncomendas() {
  const resposta = await fetch('/api/encomendas');
  todasEncomendas = await resposta.json();

  atualizarEstatisticas(todasEncomendas);
  atualizarGrafico(todasEncomendas);
  atualizarGraficoCircular(todasEncomendas);
  renderizarLista(todasEncomendas);
}

//  REGISTAR ENCOMENDA

async function registarEncomenda(event) {
  event.preventDefault();

  const descricao = document.getElementById('descricao').value;
  const aluno = document.getElementById('aluno').value;
  const tipo_entrega = document.getElementById('tipo_entrega').value;

  const resposta = await fetch('/api/encomendas', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ descricao, aluno, tipo_entrega })
  });

  if (!resposta.ok) {
    alert('Erro ao registar');
    return;
  }

  carregarEncomendas();
}


//  MUDAR ESTADO

async function mudarEstado(id, estado) {
  await fetch(`/api/encomendas/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ estado })
  });

  carregarEncomendas();
}


//  APAGAR

async function apagarEncomenda(id) {
  await fetch(`/api/encomendas/${id}`, {
    method: 'DELETE'
  });

  carregarEncomendas();
}


//  INICIAR

carregarEncomendas();