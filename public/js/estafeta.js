// ===============================
// VERIFICAÇÃO DO UTILIZADOR
// ===============================

// Obter o utilizador guardado no navegador
const utilizador = JSON.parse(localStorage.getItem('utilizador'));

// Se não existir utilizador ou se não for estafeta, volta para o login
if (!utilizador || utilizador.tipo !== 'estafeta') {
  window.location.href = 'login.html';
}

// Mostrar mensagem de boas-vindas
document.getElementById('boasVindas').textContent =
  'Bem-vindo, ' + utilizador.nome;


// ===============================
// LOGOUT
// ===============================

// Terminar sessão
function logout() {
  localStorage.removeItem('utilizador');
  window.location.href = 'login.html';
}


// ===============================
// REGISTAR ENCOMENDA
// ===============================

// Registar uma nova encomenda pelo estafeta
async function registarEncomendaEstafeta(event) {
  event.preventDefault();

  // Obter dados do formulário
  const descricao = document.getElementById('descricaoEstafeta').value.trim();
  const aluno = document.getElementById('alunoEstafeta').value.trim();

  // Verificar se os campos estão preenchidos
  if (!descricao || !aluno) {
    alert('Preenche todos os campos.');
    return;
  }

  // Enviar encomenda para o servidor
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

  // Verificar erro
  if (!resposta.ok) {
    alert('Erro: ' + (dados.erro || 'Não foi possível registar a encomenda.'));
    return;
  }

  // Limpar campos
  document.getElementById('descricaoEstafeta').value = '';
  document.getElementById('alunoEstafeta').value = '';

  alert('Encomenda registada com sucesso pelo estafeta.');
}


// ===============================
// VALIDAÇÃO DO QR CODE
// ===============================

// Enviar código QR para validação no servidor
async function enviarCodigo(codigo) {
  const resposta = await fetch('/api/validar', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ codigo })
  });

  const dados = await resposta.json();
  const resultado = document.getElementById('resultado');

  // Mostrar erro se a validação falhar
  if (!resposta.ok) {
    resultado.className = 'error-box';
    resultado.textContent =
      'Erro: ' + (dados.erro || 'Não foi possível validar o QR.');
    return;
  }

  // Mostrar resultado se a validação correr bem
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


// ===============================
// SCANNER QR
// ===============================

// Função executada quando o QR Code é lido com sucesso
function onScanSuccess(decodedText) {
  const resultado = document.getElementById('resultado');

  resultado.className = '';
  resultado.textContent = 'QR lido: ' + decodedText;

  // Enviar código lido para validação
  enviarCodigo(decodedText);

  // Parar o scanner após a leitura
  html5QrcodeScanner.clear();
}


// Função executada quando há falha na leitura do QR
function onScanFailure(error) {
  // Não mostramos erro porque a câmara tenta ler várias vezes por segundo
}


// Criar scanner QR usando a biblioteca html5-qrcode
let html5QrcodeScanner = new Html5QrcodeScanner(
  'reader',
  { fps: 10, qrbox: 250 },
  false
);

// Iniciar scanner
html5QrcodeScanner.render(onScanSuccess, onScanFailure);


// Tentar iniciar automaticamente a câmara
setTimeout(() => {
  const botoes = document.querySelectorAll('button');

  botoes.forEach(btn => {
    if (btn.innerText.includes('Start')) {
      btn.click();
    }
  });
}, 1000);