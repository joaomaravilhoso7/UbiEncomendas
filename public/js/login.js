// ===============================
// LOGIN DO UTILIZADOR
// ===============================

async function fazerLogin(event) {
  // Evita que a página recarregue ao submeter o formulário
  event.preventDefault();

  // ===============================
  // OBTER DADOS DO FORMULÁRIO
  // ===============================

  const nome = document.getElementById('nome').value.trim();
  const password = document.getElementById('password').value.trim();
  const mensagem = document.getElementById('mensagem');

  // Limpar mensagens anteriores
  mensagem.className = '';
  mensagem.textContent = '';

  if (!nome || !password) {
    mensagem.className = 'error-box';
    mensagem.textContent = 'Preenche o nome/email e a password.';
    return;
  }

  try {
    // ===============================
    // PEDIDO DE LOGIN AO SERVIDOR
    // ===============================

    const resposta = await fetch('/api/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        nome,
        password
      })
    });

    const dados = await resposta.json();

    // ===============================
    // TRATAR ERRO
    // ===============================

    if (!resposta.ok) {
      mensagem.className = 'error-box';
      mensagem.textContent =
        'Erro: ' + (dados.erro || 'Não foi possível iniciar sessão.');
      return;
    }

    // ===============================
    // GUARDAR SESSÃO NO NAVEGADOR
    // ===============================

    localStorage.setItem('utilizador', JSON.stringify(dados.utilizador));
    localStorage.setItem('token', dados.token);

    // ===============================
    // REDIRECIONAR POR TIPO DE UTILIZADOR
    // ===============================

    if (dados.utilizador.tipo === 'admin') {
      window.location.href = 'admin.html';
      return;
    }

    if (dados.utilizador.tipo === 'aluno') {
      window.location.href = 'aluno.html';
      return;
    }

    if (dados.utilizador.tipo === 'estafeta') {
      window.location.href = 'estafeta.html';
      return;
    }

    mensagem.className = 'error-box';
    mensagem.textContent = 'Tipo de utilizador desconhecido.';

  } catch (error) {
    mensagem.className = 'error-box';
    mensagem.textContent = 'Erro ao ligar ao servidor.';
  }
}