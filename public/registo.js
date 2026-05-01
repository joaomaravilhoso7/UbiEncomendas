console.log('registo.js carregado');

async function criarConta(event) {
  event.preventDefault();

  alert('Botão criar conta clicado');

  const nome = document.getElementById('nome').value.trim();
  const numero_aluno = document.getElementById('numero_aluno').value.trim();
  const email = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value.trim();
  const mensagem = document.getElementById('mensagem');

  if (!nome || !numero_aluno || !email || !password) {
    mensagem.className = 'error-box';
    mensagem.textContent = 'Preenche todos os campos.';
    return;
  }

  try {
    const resposta = await fetch('/api/registar', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nome, numero_aluno, email, password })
    });

    const dados = await resposta.json();

    if (!resposta.ok) {
      mensagem.className = 'error-box';
      mensagem.textContent = dados.erro || 'Erro ao criar conta.';
      return;
    }

    mensagem.className = 'result-box';
    mensagem.textContent = dados.mensagem || 'Conta criada com sucesso. Verifica o teu email.';
  } catch (erro) {
    mensagem.className = 'error-box';
    mensagem.textContent = 'Erro ao ligar ao servidor.';
  }
}