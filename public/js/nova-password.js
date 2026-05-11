// ===============================
// NOVA PASSWORD
// ===============================

async function definirNovaPassword(event) {

  // Impede reload
  event.preventDefault();

  // Vai buscar token da URL
  const params = new URLSearchParams(window.location.search);
  const token = params.get('token');

  // Vai buscar password
  const password = document.getElementById('password').value.trim();

  // Caixa de mensagens
  const mensagem = document.getElementById('mensagem');

  mensagem.className = '';
  mensagem.textContent = '';

  // Validação
  if (!token) {
    mensagem.className = 'error-box';
    mensagem.textContent = 'Token inválido.';
    return;
  }

  try {

    // Pedido ao servidor
    const resposta = await fetch('/api/nova-password', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        token,
        password
      })
    });

    const dados = await resposta.json();

    // Erro
    if (!resposta.ok) {

      mensagem.className = 'error-box';
      mensagem.textContent =
        dados.erro || 'Erro ao alterar password.';

      return;
    }

    // Sucesso
    mensagem.className = 'result-box';
    mensagem.textContent =
      dados.mensagem || 'Password alterada com sucesso.';

    // Limpa campo
    document.getElementById('password').value = '';

  } catch (error) {

    mensagem.className = 'error-box';
    mensagem.textContent =
      'Erro ao ligar ao servidor.';
  }
}