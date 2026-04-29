// Função responsável pelo login do utilizador
async function fazerLogin(event) {

  // Evita que a página faça reload ao submeter o formulário
  event.preventDefault();

  // ================= OBTER DADOS =================

  // Vai buscar o nome introduzido pelo utilizador
  const nome = document.getElementById('nome').value.trim();

  // Vai buscar a password
  const password = document.getElementById('password').value.trim();

  // Elemento onde vão aparecer mensagens (erro/sucesso)
  const mensagem = document.getElementById('mensagem');

  try {

    // ================= PEDIDO AO SERVIDOR =================

    // Envia um pedido POST para a API de login
    const resposta = await fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },

      // Envia os dados em formato JSON
      body: JSON.stringify({ nome, password })
    });

    // Converte a resposta para JSON
    const dados = await resposta.json();


    // ================= TRATAR ERRO =================

    // Se o login falhar (credenciais erradas)
    if (!resposta.ok) {

      // Aplica estilo de erro
      mensagem.className = 'error-box';

      // Mostra mensagem de erro
      mensagem.textContent =
        'Erro: ' + (dados.erro || 'Não foi possível iniciar sessão.');

      return;
    }


    // ================= LOGIN COM SUCESSO =================

    // Guarda os dados do utilizador no navegador (localStorage)
    localStorage.setItem('utilizador', JSON.stringify(dados.utilizador));


    // ================= REDIRECIONAR =================

    // Dependendo do tipo de utilizador, vai para a página certa
    if (dados.utilizador.tipo === 'admin') {

      window.location.href = 'admin.html';

    } else if (dados.utilizador.tipo === 'aluno') {

      window.location.href = 'aluno.html';

    } else if (dados.utilizador.tipo === 'estafeta') {

      window.location.href = 'estafeta.html';
    }

  } catch (error) {

    // ================= ERRO DE SERVIDOR =================

    // Caso o servidor não responda (ex: offline)
    mensagem.className = 'error-box';
    mensagem.textContent = 'Erro ao ligar ao servidor.';
  }
}