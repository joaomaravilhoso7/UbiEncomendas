// Função responsável pelo login do utilizador
async function fazerLogin(event) {
  event.preventDefault();

  // Obter os valores introduzidos no formulário
  const nome = document.getElementById('nome').value.trim();
  const password = document.getElementById('password').value.trim();
  const mensagem = document.getElementById('mensagem');

  try {
    // Enviar pedido de login ao servidor
    const resposta = await fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nome, password })
    });

    const dados = await resposta.json();

    // Mostrar erro caso as credenciais estejam erradas
    if (!resposta.ok) {
      mensagem.className = 'error-box';
      mensagem.textContent = 'Erro: ' + (dados.erro || 'Não foi possível iniciar sessão.');
      return;
    }

    // Guardar utilizador no localStorage
    localStorage.setItem('utilizador', JSON.stringify(dados.utilizador));

    // Redirecionar conforme o tipo de utilizador
    if (dados.utilizador.tipo === 'admin') {
      window.location.href = 'admin.html';
    } else if (dados.utilizador.tipo === 'aluno') {
      window.location.href = 'aluno.html';
    } else if (dados.utilizador.tipo === 'estafeta') {
      window.location.href = 'estafeta.html';
    }
  } catch (error) {
    // Erro caso o servidor não responda
    mensagem.className = 'error-box';
    mensagem.textContent = 'Erro ao ligar ao servidor.';
  }
}