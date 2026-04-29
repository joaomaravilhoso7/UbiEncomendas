// ===============================
// VERIFICAÇÃO DO UTILIZADOR
// ===============================

// Vai buscar o utilizador guardado no navegador
const utilizador = JSON.parse(localStorage.getItem('utilizador'));

// Se não existir utilizador ou se não for aluno, volta para o login
if (!utilizador || utilizador.tipo !== 'aluno') {
  window.location.href = 'login.html';
}

// Mostra mensagem de boas-vindas
document.getElementById('boasVindas').textContent =
  'Bem-vindo, ' + utilizador.nome;


// ===============================
// LOGOUT
// ===============================

// Termina a sessão
function logout() {
  localStorage.removeItem('utilizador');
  window.location.href = 'login.html';
}


// ===============================
// MOSTRAR SECÇÕES
// ===============================

// Mostra a secção escolhida e esconde as restantes
function mostrarSecaoAluno(secao) {
  document.getElementById('secao-encomendas').style.display = 'none';
  document.getElementById('secao-notificacoes').style.display = 'none';

  if (secao === 'encomendas') {
    document.getElementById('secao-encomendas').style.display = 'block';
  }

  if (secao === 'notificacoes') {
    document.getElementById('secao-notificacoes').style.display = 'block';
  }
}


// ===============================
// ESTADO DA ENCOMENDA
// ===============================

// Devolve a classe CSS correspondente ao estado da encomenda
function classeEstado(estado) {
  if (estado === 'Registada') return 'status status-registada';
  if (estado === 'Disponível para levantamento') return 'status status-disponivel';
  if (estado === 'Levantada') return 'status status-levantada';
  if (estado === 'Entregue') return 'status status-entregue';

  return 'status';
}


// ===============================
// CARREGAR ENCOMENDAS
// ===============================

// Vai buscar à API todas as encomendas do aluno
async function carregarEncomendas(nome) {
  const resposta = await fetch(`/api/encomendas/aluno/${encodeURIComponent(nome)}`);
  const encomendas = await resposta.json();

  const lista = document.getElementById('lista');
  lista.innerHTML = '';

  if (!resposta.ok) {
    lista.innerHTML = `
      <li class="list-item">
        Erro: ${encomendas.erro || 'Não foi possível carregar as encomendas.'}
      </li>
    `;
    return;
  }

  if (encomendas.length === 0) {
    lista.innerHTML = '<li class="list-item">Não tens encomendas.</li>';
    return;
  }

  // Criar um item visual para cada encomenda
  encomendas.forEach((e) => {
    const item = document.createElement('li');
    item.className = 'list-item';

    item.innerHTML = `
      <strong>${e.descricao}</strong><br>
      Tipo de entrega: ${e.tipo_entrega || '-'}<br>

      <span class="${classeEstado(e.estado)}">${e.estado}</span>

      <div class="meta">
        Entrada no sistema: ${e.data_rececao || 'Sem informação'}<br>
        Disponível para levantamento: ${e.data_disponivel || 'Ainda não disponível'}<br>
        Levantamento: ${e.data_levantamento || 'Ainda não levantada'}<br>
        Entrega: ${e.data_entrega || 'Ainda não entregue'}
      </div>

      ${e.qr ? `<img class="qr-img" src="${e.qr}" alt="QR Code">` : ''}

      <br>
      <small class="small">Código QR: ${e.codigo_qr || '-'}</small>
    `;

    lista.appendChild(item);
  });
}


// ===============================
// CARREGAR NOTIFICAÇÕES
// ===============================

// Vai buscar à API todas as notificações do aluno
async function carregarNotificacoes(nome) {
  const resposta = await fetch(`/api/notificacoes/${encodeURIComponent(nome)}`);
  const notificacoes = await resposta.json();

  const lista = document.getElementById('notificacoesLista');
  lista.innerHTML = '';

  // Contadores de notificações
  const contadorMenu = document.getElementById('contadorNotificacoes');
  const contadorCard = document.getElementById('contadorNotificacoesCard');

  if (!resposta.ok) {
    lista.innerHTML = `
      <li class="list-item">
        Erro: ${notificacoes.erro || 'Não foi possível carregar as notificações.'}
      </li>
    `;
    return;
  }

  // Atualizar número de notificações
  if (contadorMenu) contadorMenu.textContent = notificacoes.length;
  if (contadorCard) contadorCard.textContent = notificacoes.length;

  // Mostrar ou esconder badge das notificações
  if (notificacoes.length === 0) {
    if (contadorMenu) contadorMenu.style.display = 'none';
    if (contadorCard) contadorCard.style.display = 'none';

    lista.innerHTML = '<li class="list-item">Sem notificações.</li>';
    return;
  }

  if (contadorMenu) contadorMenu.style.display = 'inline-flex';
  if (contadorCard) contadorCard.style.display = 'inline-flex';

  // Criar um item visual para cada notificação
  notificacoes.forEach((n) => {
    const item = document.createElement('li');
    item.className = 'list-item';

    item.innerHTML = `
      <strong>Notificação</strong>
      <div class="meta">${n.mensagem}</div>
    `;

    lista.appendChild(item);
  });
}


// ===============================
// EXPORTAR PDF
// ===============================

// Gera um PDF com as encomendas do aluno
async function exportarPDFAluno() {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();

  const resposta = await fetch(`/api/encomendas/aluno/${encodeURIComponent(utilizador.nome)}`);
  const encomendas = await resposta.json();

  if (!resposta.ok) {
    alert('Erro ao gerar PDF.');
    return;
  }

  const dataAtual = new Date().toLocaleString('pt-PT');
  let y = 15;

  // Cabeçalho azul do PDF
  doc.setFillColor(31, 78, 121);
  doc.rect(0, 0, 210, 28, 'F');

  // Texto do cabeçalho
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.text('UbiEncomendas', 14, 12);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.text('Relatório do Aluno', 14, 20);
  doc.text(`Data de emissão: ${dataAtual}`, 138, 20);

  y = 38;

  // Nome do aluno
  doc.setTextColor(0, 0, 0);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text(`Aluno: ${utilizador.nome}`, 14, y);
  y += 10;

  // Caso não existam encomendas
  if (encomendas.length === 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(11);
    doc.text('Não existem encomendas registadas para este aluno.', 14, y);
  } else {

    // Escrever cada encomenda no PDF
    encomendas.forEach((e) => {

      // Se chegar ao fim da página, cria uma nova
      if (y > 255) {
        doc.addPage();
        y = 20;
      }

      // Caixa da encomenda
      doc.setDrawColor(220, 220, 220);
      doc.roundedRect(14, y - 4, 182, 36, 3, 3);

      // Dados da encomenda
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.text(`Encomenda #${e.id}`, 18, y + 2);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.text(`Descrição: ${e.descricao || '-'}`, 18, y + 8);
      doc.text(`Estado: ${e.estado || '-'}`, 18, y + 14);
      doc.text(`Tipo de entrega: ${e.tipo_entrega || '-'}`, 18, y + 20);

      doc.text(`Entrada: ${e.data_rececao || '-'}`, 105, y + 8);
      doc.text(`Levantamento: ${e.data_levantamento || '-'}`, 105, y + 14);
      doc.text(`Entrega: ${e.data_entrega || '-'}`, 105, y + 20);

      y += 40;
    });
  }

  // Guardar o PDF
  doc.save(`encomendas_${utilizador.nome}.pdf`);
}


// ===============================
// INICIALIZAÇÃO
// ===============================

// Carrega encomendas e notificações quando a página abre
async function carregarTudo() {
  await carregarEncomendas(utilizador.nome);
  await carregarNotificacoes(utilizador.nome);
}

carregarTudo();