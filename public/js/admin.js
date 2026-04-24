// =============================
// CONTROLO DE SESSÃO
// =============================

const utilizador = JSON.parse(localStorage.getItem('utilizador'));

if (!utilizador || utilizador.tipo !== 'admin') {
  window.location.href = 'login.html';
}

document.getElementById('boasVindas').textContent =
  'Bem-vindo, ' + utilizador.nome;

function logout() {
  localStorage.removeItem('utilizador');
  window.location.href = 'login.html';
}


// =============================
// VARIÁVEIS GLOBAIS
// =============================

let todasEncomendas = [];
let grafico = null;
let graficoCircular = null;
let graficoAluno = null;


// =============================
// CORES DOS GRÁFICOS
// =============================

const CORES_GRAFICO = [
  '#4da3ff', // Registada
  '#ff5c5c', // Disponível
  '#ffa94d', // Levantada
  '#ffd43b'  // Entregue
];


// =============================
// ESTADOS
// =============================

function classeEstado(estado) {
  if (estado === 'Registada') return 'status status-registada';
  if (estado === 'Disponível para levantamento') return 'status status-disponivel';
  if (estado === 'Levantada') return 'status status-levantada';
  if (estado === 'Entregue') return 'status status-entregue';
  return 'status';
}


// =============================
// ESTATÍSTICAS
// =============================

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


// =============================
// GRÁFICOS
// =============================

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
        backgroundColor: CORES_GRAFICO,
        borderWidth: 1
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        y: {
          beginAtZero: true,
          ticks: { precision: 0 }
        }
      }
    }
  });
}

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
        backgroundColor: CORES_GRAFICO,
        borderWidth: 1
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { position: 'bottom' }
      }
    }
  });
}

function atualizarGraficoPorAluno(encomendas) {
  const contagemPorAluno = {};

  encomendas.forEach((e) => {
    contagemPorAluno[e.aluno] = (contagemPorAluno[e.aluno] || 0) + 1;
  });

  const ctx = document.getElementById('graficoPorAluno').getContext('2d');

  if (graficoAluno) graficoAluno.destroy();

  graficoAluno = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: Object.keys(contagemPorAluno),
      datasets: [{
        label: 'Número de encomendas por aluno',
        data: Object.values(contagemPorAluno),
        backgroundColor: '#4da3ff',
        borderWidth: 1
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        y: {
          beginAtZero: true,
          ticks: { precision: 0 }
        }
      }
    }
  });
}


// =============================
// LISTA DE ENCOMENDAS
// =============================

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
      Tipo de entrega: ${e.tipo_entrega || '-'}<br>

      <span class="${classeEstado(e.estado)}">${e.estado}</span>

      <div class="meta">
        Data e hora de entrada: ${e.data_rececao || 'Sem informação'}<br>
        Data disponível: ${e.data_disponivel || 'Ainda não disponível'}<br>
        Data de levantamento: ${e.data_levantamento || 'Ainda não levantada'}<br>
        Data de entrega: ${e.data_entrega || 'Ainda não entregue'}<br>
        Última atualização: ${e.data_atualizacao || 'Sem informação'}
      </div>

      ${e.qr ? `
        <img class="qr-img" src="${e.qr}" alt="QR Code">
        <br>
        <small class="small">Código QR: ${e.codigo_qr || '-'}</small>
      ` : ''}

      <div class="actions">
        <button class="btn-warning" onclick="mudarEstado(${e.id}, 'Disponível para levantamento')">
          Disponível
        </button>

        <button class="btn-success" onclick="mudarEstado(${e.id}, 'Levantada')">
          Levantada
        </button>

        <button class="btn-purple" onclick="mudarEstado(${e.id}, 'Entregue')">
          Entregue
        </button>

        <button class="btn-danger" onclick="apagarEncomenda(${e.id})">
          Apagar
        </button>
      </div>
    `;

    lista.appendChild(item);
  });
}


// =============================
// FILTROS
// =============================

function aplicarFiltros() {
  const nomePesquisa = document.getElementById('pesquisaAluno').value.trim().toLowerCase();
  const estadoSelecionado = document.getElementById('filtroEstado').value;

  const filtradas = todasEncomendas.filter((e) => {
    const correspondeNome = e.aluno.toLowerCase().includes(nomePesquisa);
    const correspondeEstado = estadoSelecionado === '' || e.estado === estadoSelecionado;

    return correspondeNome && correspondeEstado;
  });

  renderizarLista(filtradas);
}


// =============================
// API - ENCOMENDAS
// =============================

async function carregarEncomendas() {
  const resposta = await fetch('/api/encomendas');
  todasEncomendas = await resposta.json();

  atualizarEstatisticas(todasEncomendas);
  atualizarGrafico(todasEncomendas);
  atualizarGraficoCircular(todasEncomendas);
  atualizarGraficoPorAluno(todasEncomendas);

  aplicarFiltros();
}

async function registarEncomenda(event) {
  event.preventDefault();

  const descricao = document.getElementById('descricao').value.trim();
  const aluno = document.getElementById('aluno').value.trim();
  const tipo_entrega = document.getElementById('tipo_entrega').value;

  if (!descricao || !aluno || !tipo_entrega) {
    alert('Preenche todos os campos.');
    return;
  }

  const resposta = await fetch('/api/encomendas', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ descricao, aluno, tipo_entrega })
  });

  const dados = await resposta.json();

  if (!resposta.ok) {
    alert('Erro: ' + (dados.erro || 'Não foi possível registar a encomenda.'));
    return;
  }

  document.getElementById('descricao').value = '';
  document.getElementById('aluno').value = '';
  document.getElementById('tipo_entrega').value = '';

  carregarEncomendas();
}

async function mudarEstado(id, novoEstado) {
  const resposta = await fetch(`/api/encomendas/${id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ estado: novoEstado })
  });

  const dados = await resposta.json();

  if (!resposta.ok) {
    alert('Erro: ' + (dados.erro || 'Não foi possível atualizar o estado.'));
    return;
  }

  carregarEncomendas();
}

async function apagarEncomenda(id) {
  const resposta = await fetch(`/api/encomendas/${id}`, {
    method: 'DELETE'
  });

  const dados = await resposta.json();

  if (!resposta.ok) {
    alert('Erro: ' + (dados.erro || 'Não foi possível apagar a encomenda.'));
    return;
  }

  carregarEncomendas();
}


// =============================
// VALIDAR QR PELO ADMIN
// =============================

async function enviarCodigo(codigo) {
  const resultado = document.getElementById('resultado');

  const resposta = await fetch('/api/validar', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ codigo })
  });

  const dados = await resposta.json();

  if (!resposta.ok) {
    resultado.className = 'error-box';
    resultado.textContent = 'Erro: ' + (dados.erro || 'Não foi possível validar o QR.');
    return;
  }

  resultado.className = 'result-box';
  resultado.innerHTML = `
    Encomenda validada com sucesso!<br>
    Encomenda: ${dados.encomenda.descricao}<br>
    Aluno: ${dados.encomenda.aluno}<br>
    Estado anterior: ${dados.encomenda.estadoAnterior}<br>
    Novo estado: ${dados.encomenda.novoEstado}<br>
    Data de levantamento: ${dados.encomenda.dataLevantamento || 'Sem informação'}
  `;

  carregarEncomendas();
}

async function validarQRManual() {
  const codigo = document.getElementById('codigoQR').value.trim();

  if (!codigo) {
    alert('Insere o código do QR.');
    return;
  }

  await enviarCodigo(codigo);
}

function onScanSuccess(decodedText) {
  const resultado = document.getElementById('resultado');

  resultado.className = '';
  resultado.textContent = 'QR lido: ' + decodedText;

  enviarCodigo(decodedText);

  if (html5QrcodeScanner) {
    html5QrcodeScanner.clear();
  }
}

function onScanFailure(error) {
  // Não mostra erros constantes enquanto procura QR
}


// =============================
// INICIAR SCANNER
// =============================

let html5QrcodeScanner = null;

function iniciarScanner() {
  if (!document.getElementById('reader')) return;

  html5QrcodeScanner = new Html5QrcodeScanner(
    'reader',
    {
      fps: 10,
      qrbox: { width: 250, height: 250 }
    },
    false
  );

  html5QrcodeScanner.render(onScanSuccess, onScanFailure);
}


// =============================
// EXPORTAR PDF
// =============================

async function exportarPDF() {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();

  const dataAtual = new Date().toLocaleString('pt-PT');
  let y = 15;

  doc.setFillColor(31, 78, 121);
  doc.rect(0, 0, 210, 28, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.text('UbiEncomendas', 14, 12);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.text('Relatório de Encomendas', 14, 20);
  doc.text(`Data de emissão: ${dataAtual}`, 140, 20);

  y = 38;

  doc.setTextColor(0, 0, 0);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('Resumo Geral', 14, y);
  y += 8;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.text(`Total de encomendas: ${todasEncomendas.length}`, 14, y);
  y += 10;

  todasEncomendas.forEach((e) => {
    if (y > 255) {
      doc.addPage();
      y = 20;
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text(`Encomenda #${e.id}`, 14, y);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text(`Descrição: ${e.descricao || '-'}`, 14, y + 6);
    doc.text(`Aluno: ${e.aluno || '-'}`, 14, y + 12);
    doc.text(`Estado: ${e.estado || '-'}`, 14, y + 18);

    y += 30;
  });

  doc.save('relatorio_ubiencomendas.pdf');
}


// =============================
// INICIALIZAÇÃO
// =============================

carregarEncomendas();
iniciarScanner();