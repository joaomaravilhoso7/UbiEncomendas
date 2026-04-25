const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// Caminho para a base de dados
const dbPath = path.join(__dirname, 'ubiencomendas.db');

// Criar ligação
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Erro ao ligar à base de dados:', err.message);
  } else {
    console.log('Ligado à base de dados SQLite.');
  }
});

module.exports = db;