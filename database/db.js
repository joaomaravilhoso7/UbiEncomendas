const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// 🔥 Usa variável de ambiente se existir
const dbPath = process.env.DB_PATH || path.join(__dirname, 'ubiencomendas.db');

const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Erro ao ligar à base de dados:', err.message);
  } else {
    console.log('Ligado à base de dados SQLite.');
  }
});

module.exports = db;