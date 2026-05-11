// ===============================
// RECUPERAÇÃO DE PASSWORD
// ===============================

async function recuperarPassword(event) {

  // Impede reload da página
  event.preventDefault();

  // Vai buscar email
  const email = document.getElementById('email').value.trim();

  // Caixa de mensagens
  const mensagem = document.getElementById('mensagem');

  // Limpa mensagens anteriores
  mensagem.className = '';
  mensagem.textContent = '';

  try {

    // Pedido ao servidor
    const resposta = await fetch('/api/recuperar-password', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ email })
    });

    const dados = await resposta.json();

    // Erro
    if (!resposta.ok) {

      mensagem.className = 'error-box';
      mensagem.textContent =
        dados.erro || 'Erro ao recuperar password.';

      return;
    }

    // Sucesso
    mensagem.className = 'result-box';
    mensagem.textContent =
      dados.mensagem || 'Verifica o teu email.';

    // Limpa campo
    document.getElementById('email').value = '';

  } catch (error) {

    mensagem.className = 'error-box';
    mensagem.textContent =
      'Erro ao ligar ao servidor.';
  }
}