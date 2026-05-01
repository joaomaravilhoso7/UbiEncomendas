// ===============================
// SCRIPT DE REGISTO DE ALUNO
// ===============================

// Confirma que o ficheiro carregou
console.log('registo.js carregado');

// Função chamada ao submeter o formulário
async function criarConta(event) {
  event.preventDefault(); // evita reload da página

  console.log('Formulário submetido');

  // ===============================
  // OBTER DADOS DO FORMULÁRIO
  // ===============================
  const nome = document.getElementById('nome').value.trim();
  const numero_aluno = document.getElementById('numero_aluno').value.trim();
  const email = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value.trim();
  const mensagem = document.getElementById('mensagem');

  // Limpar mensagens anteriores
  mensagem.className = '';
  mensagem.textContent = '';

  // ===============================
  // VALIDAÇÃO
  // ===============================
  if (!nome || !numero_aluno || !email || !password) {
    mensagem.className = 'error-box';
    mensagem.textContent = 'Preenche todos os campos.';
    return;
  }

  try {
    // ===============================
    // PEDIDO AO SERVIDOR
    // ===============================
    const resposta = await fetch('/api/registar', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nome,
        numero_aluno,
        email,
        password
      })
    });

    // 🔴 IMPORTANTE: ver resposta antes de converter
    if (!resposta.ok) {
      const erroTexto = await resposta.text();
      console.error('Erro do servidor:', erroTexto);

      mensagem.className = 'error-box';
      mensagem.textContent = 'Erro ao criar conta (ver consola).';
      return;
    }

    const dados = await resposta.json();

    // ===============================
    // SUCESSO
    // ===============================
    mensagem.className = 'result-box';
    mensagem.textContent =
      dados.mensagem || 'Conta criada com sucesso. Verifica o teu email.';

    // Limpar formulário
    document.getElementById('nome').value = '';
    document.getElementById('numero_aluno').value = '';
    document.getElementById('email').value = '';
    document.getElementById('password').value = '';

  } catch (erro) {
    console.error('Erro de ligação:', erro);

    mensagem.className = 'error-box';
    mensagem.textContent = 'Erro ao ligar ao servidor.';
  }
}