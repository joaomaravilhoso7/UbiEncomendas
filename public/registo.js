// ===============================
// REGISTO DE NOVA CONTA DE ALUNO
// ===============================

async function criarConta(event) {
  event.preventDefault();

  const nome = document.getElementById('nome').value.trim();
  const numero_aluno = document.getElementById('numero_aluno').value.trim();
  const email = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value.trim();
  const mensagem = document.getElementById('mensagem');

  mensagem.className = '';
  mensagem.textContent = '';

  if (!nome || !numero_aluno || !email || !password) {
    mensagem.className = 'error-box';
    mensagem.textContent = 'Preenche todos os campos.';
    return;
  }

  try {
    const resposta = await fetch('/api/registar', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        nome,
        numero_aluno,
        email,
        password
      })
    });

    const dados = await resposta.json();

    if (!resposta.ok) {
      mensagem.className = 'error-box';
      mensagem.textContent = dados.erro || 'Erro ao criar conta.';
      return;
    }

    mensagem.className = 'result-box';
    mensagem.textContent = dados.mensagem || 'Conta criada com sucesso. Verifica o teu email.';

    document.getElementById('nome').value = '';
    document.getElementById('numero_aluno').value = '';
    document.getElementById('email').value = '';
    document.getElementById('password').value = '';

  } catch (erro) {
    mensagem.className = 'error-box';
    mensagem.textContent = 'Erro ao ligar ao servidor.';
  }
}