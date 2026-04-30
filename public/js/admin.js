// ===============================
// CONTROLO DE SESSÃO
// ===============================

// Vai buscar o utilizador guardado no navegador
const utilizador = JSON.parse(localStorage.getItem('utilizador'));

// Se não existir utilizador ou se não for admin, volta para o login
if (!utilizador || utilizador.tipo !== 'admin') {
  window.location.href = 'login.html';
}

// Mostra mensagem de boas-vindas
document.getElementById('boasVindas').textContent =
  'Bem-vindo, ' + utilizador.nome;

// Terminar sessão
function logout() {
  localStorage.removeItem('utilizador');
  window.location.href = 'login.html';
}


// ===============================
// CORES DOS ESTADOS
// ===============================

const CORES = {
  registada: '#e74c3c',
  disponivel: '#3498db',
  levantada: '#27ae60',
  entregue: '#8e44ad'
};


// ===============================
// CLASSE CSS DO ESTADO
// ===============================

// Devolve a classe CSS conforme o estado da encomenda
function classeEstado(estado) {
  if (estado === 'Registada') return 'status status-registada';
  if (estado === 'Disponível para levantamento') return 'status status-disponivel';
  if (estado === 'Levantada') return 'status status-levantada';
  if (estado === 'Entregue') return 'status status-entregue';

  return 'status';
}


// ===============================
// VARIÁVEIS GLOBAIS
// ===============================

// Guarda todas as encomendas carregadas da base de dados
let todasEncomendas = [];

// Guardam os gráficos para poder atualizar sem duplicar
let grafico = null;
let graficoCircular = null;
let graficoAluno = null;


// ===============================
// ESTATÍSTICAS
// ===============================

// Atualiza os cartões do dashboard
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


// ===============================
// GRÁFICO DE BARRAS
// ===============================

// Atualiza o gráfico de barras com a quantidade por estado
function atualizarGrafico(encomendas) {
  const registadas = encomendas.filter(e => e.estado === 'Registada').length;
  const disponiveis = encomendas.filter(e => e.estado === 'Disponível para levantamento').length;
  const levantadas = encomendas.filter(e => e.estado === 'Levantada').length;
  const entregues = encomendas.filter(e => e.estado === 'Entregue').length;

  const ctx = document.getElementById('graficoEstados').getContext('2d');

  // Remove o gráfico anterior antes de criar outro
  if (grafico) grafico.destroy();

  grafico = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: ['Registadas', 'Disponíveis', 'Levantadas', 'Entregues'],
      datasets: [{
        label: 'Número de encomendas',
        data: [registadas, disponiveis, levantadas, entregues],
        backgroundColor: [
          CORES.registada,
          CORES.disponivel,
          CORES.levantada,
          CORES.entregue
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


// ===============================
// GRÁFICO CIRCULAR
// ===============================

// Atualiza o gráfico circular com a distribuição por estado
function atualizarGraficoCircular(encomendas) {
  const registadas = encomendas.filter(e => e.estado === 'Registada').length;
  const disponiveis = encomendas.filter(e => e.estado === 'Disponível para levantamento').length;
  const levantadas = encomendas.filter(e => e.estado === 'Levantada').length;
  const entregues = encomendas.filter(e => e.estado === 'Entregue').length;

  const ctx = document.getElementById('graficoCircularEstados').getContext('2d');

  // Remove o gráfico anterior antes de criar outro
  if (graficoCircular) graficoCircular.destroy();

  graficoCircular = new Chart(ctx, {
    type: 'pie',
    data: {
      labels: ['Registadas', 'Disponíveis', 'Levantadas', 'Entregues'],
      datasets: [{
        data: [registadas, disponiveis, levantadas, entregues],
        backgroundColor: [
          CORES.registada,
          CORES.disponivel,
          CORES.levantada,
          CORES.entregue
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


// ===============================
// LISTA DE ENCOMENDAS
// ===============================

// Mostra as encomendas no histórico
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

      ${e.qr ? `<img class="qr-img" src="${e.qr}" alt="QR Code">` : ''}

      <div class="actions">
  <button class="btn-disponivel" onclick="mudarEstado(${e.id}, 'Disponível para levantamento')">Disponível</button>
  <button class="btn-levantada" onclick="mudarEstado(${e.id}, 'Levantada')">Levantada</button>
  <button class="btn-entregue" onclick="mudarEstado(${e.id}, 'Entregue')">Entregue</button>
  <button class="btn-apagar" onclick="apagarEncomenda(${e.id})">Apagar</button>
</div>
    `;

    lista.appendChild(item);
  });
}


// ===============================
// CARREGAR ENCOMENDAS
// ===============================

// Vai buscar todas as encomendas à API
async function carregarEncomendas() {
  const resposta = await fetch('/api/encomendas');
  todasEncomendas = await resposta.json();

  atualizarEstatisticas(todasEncomendas);
  atualizarGrafico(todasEncomendas);
  atualizarGraficoCircular(todasEncomendas);
  renderizarLista(todasEncomendas);
}


// ===============================
// REGISTAR ENCOMENDA
// ===============================

// Regista uma nova encomenda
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

// Mostrar aviso de sucesso
alert('Encomenda registada com sucesso.');

// Limpar formulário
document.getElementById('descricao').value = '';
document.getElementById('aluno').value = '';
document.getElementById('tipo_entrega').selectedIndex = 0;

// Atualiza a lista e os gráficos
carregarEncomendas();
}


// ===============================
// MUDAR ESTADO
// ===============================

// Atualiza o estado de uma encomenda
async function mudarEstado(id, estado) {
  await fetch(`/api/encomendas/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ estado })
  });

  carregarEncomendas();
}


// ===============================
// APAGAR ENCOMENDA
// ===============================

// Apaga uma encomenda
async function apagarEncomenda(id) {
  await fetch(`/api/encomendas/${id}`, {
    method: 'DELETE'
  });

  carregarEncomendas();
}

// ======= esta função ajuda a filtrar e a desenhar a lista 
function aplicarFiltros() {
  const pesquisa = document.getElementById('pesquisaAluno').value.toLowerCase();
  const estado = document.getElementById('filtroEstado').value;

  let filtradas = todasEncomendas;

  if (pesquisa) {
    filtradas = filtradas.filter(e =>
      e.aluno.toLowerCase().includes(pesquisa)
    );
  }

  <option value="Todos">Todos</option> {
    filtradas = filtradas.filter(e => e.estado === estado);
  }

  renderizarLista(filtradas);
  atualizarEstatisticas(filtradas);
  atualizarGrafico(filtradas);
  atualizarGraficoCircular(filtradas);
}
// ===============================
// SCANNER QR COM CÂMARA
// ===============================

function iniciarScannerQR() {
  const reader = document.getElementById('reader');

  if (!reader) return;

  const scanner = new Html5QrcodeScanner(
    'reader',
    {
      fps: 10,
      qrbox: {
        width: 250,
        height: 250
      }
    },
    false
  );

  scanner.render(
    async (codigo) => {
      await validarCodigoQR(codigo);
    },
    (erro) => {
      // Erros normais de leitura são ignorados para não encher a consola
    }
  );
}

// ===============================
// VALIDAR CÓDIGO QR
// ===============================

async function validarCodigoQR(codigo) {
  const resposta = await fetch('/api/validar', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ codigo })
  });

  const dados = await resposta.json();
  const resultado = document.getElementById('resultado');

  if (!resposta.ok) {
    resultado.className = 'error-box';
    resultado.textContent = dados.erro || 'Erro ao validar QR Code.';
    return;
  }

  resultado.className = 'result-box';
  resultado.textContent = dados.mensagem || 'Encomenda validada com sucesso.';

  carregarEncomendas();
}

// Validação manual
async function validarQRManual() {
  const codigo = document.getElementById('codigoQR').value.trim();

  if (!codigo) {
    alert('Insere o código QR.');
    return;
  }

  await validarCodigoQR(codigo);

  document.getElementById('codigoQR').value = '';
}
iniciarScannerQR();
carregarEncomendas();