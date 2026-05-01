// ===============================
// REGISTO DE NOVA CONTA
// ===============================

// Função chamada quando o formulário é submetido
async function criarConta(event) {
  event.preventDefault(); // evita reload da página

  // ===============================
  // OBTER VALORES DOS INPUTS
  // ===============================
  const nome = document.getElementById('nome').value.trim();
  const numero = document.getElementById('numero').value.trim();
  const password = document.getElementById('password').value.trim();

  const mensagem = document.getElementById('mensagem');

  // ===============================
  // VALIDAÇÃO BÁSICA
  // ===============================
  if (!nome || !numero || !password) {
    mensagem.className = 'error-box';
    mensagem.textContent = 'Preenche todos os campos.';
    return;
  }

  try {

    // ===============================
    // PEDIDO À API
    // ===============================
    const resposta = await fetch('/api/registar', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        nome,
        numero_aluno: numero,
        password
      })
    });

    const dados = await resposta.json();

    // ===============================
    // TRATAR ERRO
    // ===============================
    if (!resposta.ok) {
      mensagem.className = 'error-box';
      mensagem.textContent = dados.erro || 'Erro ao criar conta.';
      return;
    }

    // ===============================
    // SUCESSO
    // ===============================
    mensagem.className = 'result-box';
    mensagem.textContent = 'Conta criada com sucesso! Verifica o teu email.';

    // Limpar formulário
    document.getElementById('nome').value = '';
    document.getElementById('numero').value = '';
    document.getElementById('password').value = '';

  } catch (erro) {

    // ===============================
    // ERRO DE REDE
    // ===============================
    mensagem.className = 'error-box';
    mensagem.textContent = 'Erro de ligação ao servidor.';
  }
}