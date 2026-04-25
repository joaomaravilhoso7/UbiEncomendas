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
    INSERT INTO utilizadores (nome, password, tipo)
    SELECT 'admin', '1234', 'admin'
    WHERE NOT EXISTS (SELECT 1 FROM utilizadores WHERE nome='admin')
  `);

  db.run(`
    INSERT INTO utilizadores (nome, password, tipo)
    SELECT 'antonieta', '1234', 'funcionario'
    WHERE NOT EXISTS (SELECT 1 FROM utilizadores WHERE nome='antonieta')
  `);

  db.run(`
    INSERT INTO utilizadores (nome, password, tipo)
    SELECT 'estafeta1', '1234', 'estafeta'
    WHERE NOT EXISTS (SELECT 1 FROM utilizadores WHERE nome='estafeta1')
  `);

});

module.exports = db;