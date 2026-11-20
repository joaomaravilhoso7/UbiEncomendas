const chaveTema = 'ubiencomendas-tema';
const temaDoSistema = window.matchMedia('(prefers-color-scheme: dark)');

let preferencia = localStorage.getItem(chaveTema) || 'system';

function aplicarTema() {
  const temaEfetivo = preferencia === 'system'
    ? (temaDoSistema.matches ? 'dark' : 'light')
    : preferencia;

  document.documentElement.dataset.theme = temaEfetivo;
}

aplicarTema();
temaDoSistema.addEventListener('change', aplicarTema);

document.addEventListener('DOMContentLoaded', () => {
  const seletor = document.getElementById('tema');
  seletor.value = preferencia;

  seletor.addEventListener('change', () => {
    preferencia = seletor.value;
    localStorage.setItem(chaveTema, preferencia);
    aplicarTema();
  });
});