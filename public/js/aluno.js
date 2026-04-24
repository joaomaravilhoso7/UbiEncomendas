// Obter o utilizador guardado no localStorage
const utilizador = JSON.parse(localStorage.getItem('utilizador'));

// Verificar se existe utilizador e se é do tipo aluno
if (!utilizador || utilizador.tipo !== 'aluno') {
  window.location.href = 'login.html';
}

// Mostrar mensagem de boas-vindas
document.getElementById('boasVindas').textContent = 'Bem-vindo, ' + utilizador.nome;

// Terminar sessão
function logout() {
  localStorage.removeItem('utilizador');
  window.location.href = 'login.html';
}

// Devolve a classe CSS correspondente ao estado da encomenda
function classeEstado(estado) {
  if (estado === 'Registada') return 'status status-registada';
  if (estado === 'Disponível para levantamento') return 'status status-disponivel';
  if (estado === 'Levantada') return 'status status-levantada';
  if (estado === 'Entregue') return 'status status-entregue';
  return 'status';
}

// Carregar encomendas do aluno
async function carregarEncomendas(nome) {
  const resposta = await fetch(`/api/encomendas/aluno/${encodeURIComponent(nome)}`);
  const encomendas = await resposta.json();

  const lista = document.getElementById('lista');
  lista.innerHTML = '';

  if (!resposta.ok) {
    lista.innerHTML = `<li class="list-item">Erro: ${encomendas.erro || 'Não foi possível carregar as encomendas.'}</li>`;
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

// Carregar notificações do aluno
async function carregarNotificacoes(nome) {
  const resposta = await fetch(`/api/notificacoes/${encodeURIComponent(nome)}`);
  const notificacoes = await resposta.json();

  const lista = document.getElementById('notificacoesLista');
  lista.innerHTML = '';

  if (!resposta.ok) {
    lista.innerHTML = `<li class="list-item">Erro: ${notificacoes.erro || 'Não foi possível carregar as notificações.'}</li>`;
    return;
  }

  if (notificacoes.length === 0) {
    lista.innerHTML = '<li class="list-item">Sem notificações.</li>';
    return;
  }

  // Criar um item visual para cada notificação
  notificacoes.forEach((n) => {
    const item = document.createElement('li');
    item.className = 'list-item';

    item.innerHTML = `
      <strong>Notificação</strong><br>
      <div class="meta">${n.mensagem}</div>
    `;

    lista.appendChild(item);
  });
}

// Exportar encomendas do aluno para PDF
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

  // Cabeçalho do PDF
  doc.setFillColor(31, 78, 121);
  doc.rect(0, 0, 210, 28, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.text('UbiEncomendas', 14, 12);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.text('Relatório do Aluno', 14, 20);
  doc.text(`Data de emissão: ${dataAtual}`, 138, 20);

  y = 38;

  // Identificação do aluno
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
    // Listar encomendas no PDF
    encomendas.forEach((e) => {
      if (y > 255) {
        doc.addPage();
        y = 20;
      }

      doc.setDrawColor(220, 220, 220);
      doc.roundedRect(14, y - 4, 182, 36, 3, 3);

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

  // Guardar/descarregar o PDF
  doc.save(`encomendas_${utilizador.nome}.pdf`);
}

// Carregar encomendas e notificações ao abrir a página
async function carregarTudo() {
  await carregarEncomendas(utilizador.nome);
  await carregarNotificacoes(utilizador.nome);
}

carregarTudo();