// Obter o utilizador guardado no localStorage
const utilizador = JSON.parse(localStorage.getItem('utilizador'));

// Verificar se existe utilizador e se é do tipo estafeta
if (!utilizador || utilizador.tipo !== 'estafeta') {
  window.location.href = 'login.html';
}

// Mostrar mensagem de boas-vindas
document.getElementById('boasVindas').textContent = 'Bem-vindo, ' + utilizador.nome;

// Terminar sessão
function logout() {
  localStorage.removeItem('utilizador');
  window.location.href = 'login.html';
}

// Registar uma nova encomenda pelo estafeta
async function registarEncomendaEstafeta(event) {
  event.preventDefault();

  const descricao = document.getElementById('descricaoEstafeta').value.trim();
  const aluno = document.getElementById('alunoEstafeta').value.trim();

  if (!descricao || !aluno) {
    alert('Preenche todos os campos.');
    return;
  }

  const resposta = await fetch('/api/encomendas', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      descricao,
      aluno,
      tipo_entrega: 'estafeta'
    })
  });

  const dados = await resposta.json();

  if (!resposta.ok) {
    alert('Erro: ' + (dados.erro || 'Não foi possível registar a encomenda.'));
    return;
  }

  document.getElementById('descricaoEstafeta').value = '';
  document.getElementById('alunoEstafeta').value = '';

  alert('Encomenda registada com sucesso pelo estafeta.');
}

// Enviar código QR para validação no servidor
async function enviarCodigo(codigo) {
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
}

// Validar código QR inserido manualmente
async function validarQRManual() {
  const codigo = document.getElementById('codigoQR').value.trim();

  if (!codigo) {
    alert('Insere o código do QR.');
    return;
  }

  await enviarCodigo(codigo);
}

// Função executada quando o QR Code é lido com sucesso
function onScanSuccess(decodedText) {
  const resultado = document.getElementById('resultado');

  resultado.className = '';
  resultado.textContent = 'QR lido: ' + decodedText;

  enviarCodigo(decodedText);

  // Parar o scanner após leitura
  html5QrcodeScanner.clear();
}

// Função executada se houver falha na leitura do QR
function onScanFailure(error) {
  // Não é necessário mostrar erro a cada tentativa falhada
}

// Criar scanner QR usando a biblioteca html5-qrcode
let html5QrcodeScanner = new Html5QrcodeScanner(
  'reader',
  { fps: 10, qrbox: 250 },
  false
);

// Iniciar scanner
html5QrcodeScanner.render(onScanSuccess, onScanFailure);

// Tentar iniciar automaticamente a câmera
setTimeout(() => {
  const botoes = document.querySelectorAll('button');

  botoes.forEach(btn => {
    if (btn.innerText.includes('Start')) {
      btn.click();
    }
  });
}, 1000);