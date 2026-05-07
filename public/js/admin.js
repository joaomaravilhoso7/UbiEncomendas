// ===============================
// CONTROLO DE SESSÃO
// ===============================

const utilizador = JSON.parse(localStorage.getItem('utilizador'));

if (!utilizador || utilizador.tipo !== 'admin') {
  window.location.href = 'login.html';
}

document.getElementById('boasVindas').textContent =
  'Bem-vindo, ' + utilizador.nome;

function logout() {
  localStorage.removeItem('utilizador');
  localStorage.removeItem('token');
  window.location.href = 'login.html';
}

// ===============================
// VARIÁVEIS GLOBAIS
// ===============================

let todasEncomendas = [];
let grafico = null;
let graficoCircular = null;
let graficoAluno = null;
let scannerQR = null;

const CORES = {
  registada: '#e74c3c',
  disponivel: '#3498db',
  levantada: '#27ae60',
  entregue: '#8e44ad'
};

// ===============================
// ESTADOS
// ===============================

function classeEstado(estado) {
  if (estado === 'Registada') return 'status status-registada';
  if (estado === 'Disponível para levantamento') return 'status status-disponivel';
  if (estado === 'Levantada') return 'status status-levantada';
  if (estado === 'Entregue') return 'status status-entregue';

  return 'status';
}

// ===============================
// ESTATÍSTICAS
// ===============================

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
// GRÁFICOS
// ===============================

function atualizarGrafico(encomendas) {
  const canvas = document.getElementById('graficoEstados');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');

  if (grafico) grafico.destroy();

  grafico = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: ['Registadas', 'Disponíveis', 'Levantadas', 'Entregues'],
      datasets: [{
        label: 'Número de encomendas',
        data: [
          encomendas.filter(e => e.estado === 'Registada').length,
          encomendas.filter(e => e.estado === 'Disponível para levantamento').length,
          encomendas.filter(e => e.estado === 'Levantada').length,
          encomendas.filter(e => e.estado === 'Entregue').length
        ],
        backgroundColor: [
          CORES.registada,
          CORES.disponivel,
          CORES.levantada,
          CORES.entregue
        ]
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false
    }
  });
}

function atualizarGraficoCircular(encomendas) {
  const canvas = document.getElementById('graficoCircularEstados');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');

  if (graficoCircular) graficoCircular.destroy();

  graficoCircular = new Chart(ctx, {
    type: 'pie',
    data: {
      labels: ['Registadas', 'Disponíveis', 'Levantadas', 'Entregues'],
      datasets: [{
        data: [
          encomendas.filter(e => e.estado === 'Registada').length,
          encomendas.filter(e => e.estado === 'Disponível para levantamento').length,
          encomendas.filter(e => e.estado === 'Levantada').length,
          encomendas.filter(e => e.estado === 'Entregue').length
        ],
        backgroundColor: [
          CORES.registada,
          CORES.disponivel,
          CORES.levantada,
          CORES.entregue
        ]
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false
    }
  });
}

// ===============================
// GRÁFICO POR ALUNO
// ===============================

function atualizarGraficoPorAluno(encomendas) {
  const canvas = document.getElementById('graficoPorAluno');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');

  const contagemPorAluno = {};

  encomendas.forEach((e) => {
    const aluno = e.aluno || 'Sem aluno';

    if (!contagemPorAluno[aluno]) {
      contagemPorAluno[aluno] = 0;
    }

    contagemPorAluno[aluno]++;
  });

  const nomesAlunos = Object.keys(contagemPorAluno);
  const totais = Object.values(contagemPorAluno);

  if (graficoAluno) graficoAluno.destroy();

  graficoAluno = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: nomesAlunos,
      datasets: [{
        label: 'Encomendas por aluno',
        data: totais,
        backgroundColor: '#3498db'
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false
    }
  });
}

// ===============================
// LISTAR ENCOMENDAS
// ===============================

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
      Número do aluno: ${e.numero_aluno || '-'}<br>

      <span class="${classeEstado(e.estado)}">${e.estado}</span>

      <div class="meta">
        Entrada: ${e.data_rececao || '-'}<br>
        Disponível: ${e.data_disponivel || 'Ainda não disponível'}<br>
        Levantamento: ${e.data_levantamento || 'Ainda não levantada'}<br>
        Entrega: ${e.data_entrega || 'Ainda não entregue'}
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

async function carregarEncomendas() {
  const resposta = await fetch('/api/encomendas');
  todasEncomendas = await resposta.json();

  aplicarFiltros();
}

// ===============================
// LISTAR UTILIZADORES
// ===============================

async function carregarUtilizadores() {
  const token = localStorage.getItem('token');

  const resposta = await fetch('/api/utilizadores', {
    headers: {
      Authorization: `Bearer ${token}`
    }
  });

  const utilizadores = await resposta.json();

  const lista = document.getElementById('listaUtilizadores');

  if (!lista) return;

  lista.innerHTML = '';

  if (!resposta.ok) {
    lista.innerHTML = `<li class="list-item">Erro: ${utilizadores.erro || 'Não foi possível carregar os utilizadores.'}</li>`;
    return;
  }

  if (utilizadores.length === 0) {
    lista.innerHTML = '<li class="list-item">Nenhum utilizador registado.</li>';
    return;
  }

  utilizadores.forEach((u) => {
    const item = document.createElement('li');
    item.className = 'list-item';

    item.innerHTML = `
      <strong>${u.nome}</strong><br>
      Email: ${u.email || '-'}<br>
      Número do aluno: ${u.numero_aluno || '-'}<br>
      Tipo: ${u.tipo}<br>
      Conta confirmada: ${u.confirmado === 1 ? 'Sim' : 'Não'}
    `;

    lista.appendChild(item);
  });
}

// ===============================
// REGISTAR ENCOMENDA
// ===============================

async function registarEncomenda(event) {
  event.preventDefault();

  const descricao = document.getElementById('descricao').value.trim();
  const aluno = document.getElementById('aluno').value.trim();
  const numero_aluno = document.getElementById('numero_aluno').value.trim();
  const tipo_entrega = document.getElementById('tipo_entrega').value;

  if (!descricao || !aluno || !numero_aluno || !tipo_entrega) {
    alert('Preenche todos os campos.');
    return;
  }

  const resposta = await fetch('/api/encomendas', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      descricao,
      aluno,
      numero_aluno,
      tipo_entrega
    })
  });

  const dados = await resposta.json();

  if (!resposta.ok) {
    alert('Erro: ' + (dados.erro || 'Não foi possível registar.'));
    return;
  }

  alert('Encomenda registada com sucesso.');

  document.getElementById('descricao').value = '';
  document.getElementById('aluno').value = '';
  document.getElementById('numero_aluno').value = '';
  document.getElementById('tipo_entrega').selectedIndex = 0;

  await carregarEncomendas();
}

// ===============================
// ALTERAR E APAGAR
// ===============================

async function mudarEstado(id, estado) {
  await fetch(`/api/encomendas/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ estado })
  });

  await carregarEncomendas();
}

async function apagarEncomenda(id) {
  if (!confirm('Tens a certeza que queres apagar esta encomenda?')) return;

  await fetch(`/api/encomendas/${id}`, {
    method: 'DELETE'
  });

  await carregarEncomendas();
}

// ===============================
// FILTROS
// ===============================

function aplicarFiltros() {
  const pesquisa = document.getElementById('pesquisaAluno')?.value.toLowerCase().trim() || '';
  const estado = document.getElementById('filtroEstado')?.value || 'Todos';

  let filtradas = [...todasEncomendas];

  if (pesquisa !== '') {
    filtradas = filtradas.filter(e =>
      (e.aluno || '').toLowerCase().includes(pesquisa) ||
      (e.numero_aluno || '').toLowerCase().includes(pesquisa)
    );
  }

  if (estado !== 'Todos') {
    filtradas = filtradas.filter(e => e.estado === estado);
  }

  renderizarLista(filtradas);
  atualizarEstatisticas(filtradas);
  atualizarGrafico(filtradas);
  atualizarGraficoCircular(filtradas);
  atualizarGraficoPorAluno(filtradas);
}

// ===============================
// QR CODE
// ===============================

async function validarCodigoQR(codigo) {
  const resposta = await fetch('/api/validar', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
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

  await carregarEncomendas();
}

async function validarQRManual() {
  const codigo = document.getElementById('codigoQR').value.trim();

  if (!codigo) {
    alert('Insere o código QR.');
    return;
  }

  await validarCodigoQR(codigo);
  document.getElementById('codigoQR').value = '';
}

function iniciarScannerQR() {
  const reader = document.getElementById('reader');
  if (!reader) return;

  if (typeof Html5Qrcode === 'undefined') {
    reader.innerHTML = 'Erro: biblioteca do scanner não carregou.';
    return;
  }

  scannerQR = new Html5Qrcode('reader');

  Html5Qrcode.getCameras()
    .then(cameras => {
      if (!cameras || cameras.length === 0) {
        reader.innerHTML = 'Nenhuma câmara encontrada.';
        return;
      }

      let cameraId = cameras[0].id;

      const cameraTraseira = cameras.find(camera =>
        camera.label.toLowerCase().includes('back') ||
        camera.label.toLowerCase().includes('rear') ||
        camera.label.toLowerCase().includes('traseira')
      );

      if (cameraTraseira) {
        cameraId = cameraTraseira.id;
      }

      scannerQR.start(
        cameraId,
        {
          fps: 10,
          qrbox: { width: 220, height: 220 }
        },
        async (decodedText) => {
          await validarCodigoQR(decodedText);
          await scannerQR.stop();
        }
      ).catch(() => {
        reader.innerHTML = 'Não foi possível iniciar a câmara. Verifica as permissões.';
      });
    })
    .catch(() => {
      reader.innerHTML = 'Permissão da câmara negada ou indisponível.';
    });
}

// ===============================
// INICIALIZAÇÃO
// ===============================

iniciarScannerQR();
carregarEncomendas();
carregarUtilizadores();