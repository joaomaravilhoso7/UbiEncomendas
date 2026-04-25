const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// 🔥 Usa variável de ambiente (Render) ou local
const dbPath = process.env.DB_PATH || path.join(__dirname, 'ubiencomendas.db');

// 🔌 Ligação à base de dados
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Erro ao ligar à base de dados:', err.message);
  } else {
    console.log('Ligado à base de dados SQLite.');
  }
});

// 🏗️ Criar tabelas automaticamente + dados iniciais
db.serialize(() => {

  // 👤 Tabela utilizadores
  db.run(`
    CREATE TABLE IF NOT EXISTS utilizadores (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nome TEXT,
      password TEXT,
      tipo TEXT
    )
  `);

  // 📦 Tabela encomendas
  db.run(`
    CREATE TABLE IF NOT EXISTS encomendas (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      descricao TEXT,
      aluno TEXT,
      estado TEXT,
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

  // 🔔 Tabela notificações
  db.run(`
    CREATE TABLE IF NOT EXISTS notificacoes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      aluno TEXT,
      mensagem TEXT
    )
  `);

  // 👨‍💼 Utilizadores por defeito (evita duplicados)
  db.run(`
  INSERT OR IGNORE INTO utilizadores (id, nome, password, tipo)
  VALUES (1, 'admin', '1234', 'admin')
`);

db.run(`
  INSERT OR IGNORE INTO utilizadores (id, nome, password, tipo)
  VALUES (2, 'antonieta', '1234', 'funcionario')
`);

db.run(`
  INSERT OR IGNORE INTO utilizadores (id, nome, password, tipo)
  VALUES (3, 'joao', '1234', 'aluno')
`);

db.run(`
  INSERT OR IGNORE INTO utilizadores (id, nome, password, tipo)
  VALUES (4, 'estafeta1', '1234', 'estafeta')
`);
});

module.exports = db;