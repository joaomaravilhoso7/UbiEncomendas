// ===============================
// VERIFICAÇÃO DO UTILIZADOR
// ===============================

// Obtém o utilizador guardado no navegador
const utilizador = JSON.parse(localStorage.getItem('utilizador'));

// Se não existir utilizador ou se não for estafeta, volta para o login
if (!utilizador || utilizador.tipo !== 'estafeta') {
  window.location.href = 'login.html';
}

// Mostra a mensagem de boas-vindas
document.getElementById('boasVindas').textContent =
  'Bem-vindo, ' + utilizador.nome;


// ===============================
// LOGOUT
// ===============================

// Termina a sessão do utilizador
function logout() {
  localStorage.removeItem('utilizador');
  window.location.href = 'login.html';
}


// ===============================
// REGISTAR ENCOMENDA
// ===============================

// Regista uma nova encomenda pelo estafeta
async function registarEncomendaEstafeta(event) {
  event.preventDefault();

  // Obtém os dados introduzidos no formulário
  const descricao = document.getElementById('descricaoEstafeta').value.trim();
  const aluno = document.getElementById('alunoEstafeta').value.trim();
  const numero_aluno = document.getElementById('numeroAlunoEstafeta').value.trim();

  // Verifica se os campos obrigatórios estão preenchidos
  if (!descricao || !aluno || !numero_aluno) {
    alert('Preenche todos os campos.');
    return;
  }

  // Envia a encomenda para o servidor
  const resposta = await fetch('/api/encomendas', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      descricao,
      aluno,
      numero_aluno,
      tipo_entrega: 'estafeta'
    })
  });

  const dados = await resposta.json();

  // Caso exista erro, mostra mensagem
  if (!resposta.ok) {
    alert('Erro: ' + (dados.erro || 'Não foi possível registar a encomenda.'));
    return;
  }

  // Limpa os campos após o registo
  document.getElementById('descricaoEstafeta').value = '';
  document.getElementById('alunoEstafeta').value = '';
  document.getElementById('numeroAlunoEstafeta').value = '';

  // Mensagem de sucesso
  alert('Encomenda registada com sucesso pelo estafeta.');
}


// ===============================
// VALIDAÇÃO DO QR CODE
// ===============================

// Envia o código QR para validação no servidor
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

  // Se a validação falhar, mostra erro
  if (!resposta.ok) {
    resultado.className = 'error-box';
    resultado.textContent =
      'Erro: ' + (dados.erro || 'Não foi possível validar o QR.');
    return;
  }

  // Se a validação correr bem, mostra os dados da encomenda
  resultado.className = 'result-box';
  resultado.innerHTML = `
    Encomenda validada com sucesso!<br>
    Encomenda: ${dados.encomenda.descricao}<br>
    Aluno: ${dados.encomenda.aluno}<br>
    Número do aluno: ${dados.encomenda.numero_aluno || '-'}<br>
    Estado anterior: ${dados.encomenda.estadoAnterior}<br>
    Novo estado: ${dados.encomenda.novoEstado}<br>
    Data de levantamento: ${dados.encomenda.dataLevantamento || 'Sem informação'}
  `;
}


// ===============================
// VALIDAÇÃO MANUAL DO QR CODE
// ===============================

// Valida um código QR inserido manualmente
async function validarQRManual() {
  const codigo = document.getElementById('codigoQR').value.trim();

  if (!codigo) {
    alert('Insere o código do QR.');
    return;
  }

  await enviarCodigo(codigo);

  // Limpa o campo depois da validação
  document.getElementById('codigoQR').value = '';
}


// ===============================
// SCANNER QR COM CÂMARA
// ===============================

// Variável global do scanner
let html5QrcodeScanner = null;

// Função executada quando o QR Code é lido com sucesso
function onScanSuccess(decodedText) {
  const resultado = document.getElementById('resultado');

  resultado.className = '';
  resultado.textContent = 'QR lido: ' + decodedText;

  // Envia o código lido para validação
  enviarCodigo(decodedText);

  // Para o scanner depois de ler o QR Code
  if (html5QrcodeScanner) {
    html5QrcodeScanner.clear();
  }
}

// Função executada quando há falha na leitura do QR Code
function onScanFailure(error) {
  // Não mostramos erros porque a câmara tenta ler várias vezes por segundo
}

// Inicia o scanner QR
function iniciarScanner() {
  const reader = document.getElementById('reader');

  // Se não existir a zona do scanner, não faz nada
  if (!reader) return;

  // Verifica se a biblioteca html5-qrcode foi carregada
  if (typeof Html5QrcodeScanner === 'undefined') {
    reader.innerHTML = 'Erro: biblioteca do scanner não carregou.';
    return;
  }

  // Cria o scanner QR
  html5QrcodeScanner = new Html5QrcodeScanner(
    'reader',
    {
      fps: 10,
      qrbox: {
        width: 250,
        height: 250
      },
      rememberLastUsedCamera: true
    },
    false
  );

  // Renderiza o scanner na página
  html5QrcodeScanner.render(onScanSuccess, onScanFailure);
}


// ===============================
// INICIALIZAÇÃO
// ===============================

// Inicia o scanner quando a página carrega
iniciarScanner();