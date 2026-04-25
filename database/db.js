const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// Caminho para o ficheiro da base de dados
const dbPath = path.join(__dirname, 'ubiencomendas.db');

// Criar ligação
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('❌ Erro ao ligar à base de dados:', err.message);
  } else {
    console.log('✅ Ligado à base de dados SQLite.');
  }
});

/* =========================
   CRIAR TABELAS
========================= */

db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS encomendas (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      descricao TEXT NOT NULL,
      aluno TEXT NOT NULL,
      estado TEXT DEFAULT 'Registada',
      qr TEXT,
      codigo_qr TEXT,
      data_criacao TEXT,
      data_atualizacao TEXT,
      data_rececao TEXT,
      data_disponivel TEXT,
      data_levantamento TEXT,
      data_entrega TEXT,
      tipo_entrega TEXT
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS notificacoes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      aluno TEXT NOT NULL,
      mensagem TEXT NOT NULL,
      lida INTEGER DEFAULT 0
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS utilizadores (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nome TEXT UNIQUE,
      password TEXT,
      tipo TEXT
    )
  `);

  // Utilizadores iniciais
  db.run(`
    INSERT OR IGNORE INTO utilizadores (nome, password, tipo)
    VALUES
      ('admin', '1234', 'admin'),
      ('antonieta', '1234', 'aluno'),
      ('estafeta1', '1234', 'estafeta')
  `);
});

/* =========================
   EXPORT
========================= */

module.exports = db;