// ===============================
// IMPORTAÇÃO DE MÓDULOS
// ===============================

// Biblioteca SQLite
const sqlite3 = require('sqlite3').verbose();

// Biblioteca para trabalhar com caminhos de ficheiros
const path = require('path');


// ===============================
// CONFIGURAÇÃO DA BASE DE DADOS
// ===============================

// Usa DB_PATH no Render; localmente usa database/ubiencomendas.db
const dbPath = process.env.DB_PATH || path.join(__dirname, 'ubiencomendas.db');

// Cria ou abre a base de dados
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Erro ao ligar à base de dados:', err.message);
  } else {
    console.log('Ligado à base de dados SQLite.');
  }
});


// ===============================
// CRIAÇÃO DAS TABELAS
// ===============================

db.serialize(() => {

  // -------------------------------
  // TABELA: utilizadores
  // -------------------------------
  // Guarda todos os utilizadores do sistema.
  // Para alunos, guarda também número de aluno e email.
  // O campo confirmado indica se o aluno confirmou a conta por email.
  db.run(`
    CREATE TABLE IF NOT EXISTS utilizadores (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nome TEXT,
      numero_aluno TEXT UNIQUE,
      email TEXT UNIQUE,
      password TEXT,
      tipo TEXT,
      confirmado INTEGER DEFAULT 0,
      token_confirmacao TEXT
    )
  `);

  // Compatibilidade com bases de dados antigas
  db.run(`ALTER TABLE utilizadores ADD COLUMN numero_aluno TEXT`, (err) => {
    if (err && !err.message.includes('duplicate column name')) {
      console.error('Erro ao adicionar numero_aluno aos utilizadores:', err.message);
    }
  });

  db.run(`ALTER TABLE utilizadores ADD COLUMN email TEXT`, (err) => {
    if (err && !err.message.includes('duplicate column name')) {
      console.error('Erro ao adicionar email aos utilizadores:', err.message);
    }
  });

  db.run(`ALTER TABLE utilizadores ADD COLUMN confirmado INTEGER DEFAULT 0`, (err) => {
    if (err && !err.message.includes('duplicate column name')) {
      console.error('Erro ao adicionar confirmado aos utilizadores:', err.message);
    }
  });

  db.run(`ALTER TABLE utilizadores ADD COLUMN token_confirmacao TEXT`, (err) => {
    if (err && !err.message.includes('duplicate column name')) {
      console.error('Erro ao adicionar token_confirmacao aos utilizadores:', err.message);
    }
  });


  // -------------------------------
  // TABELA: encomendas
  // -------------------------------
  db.run(`
    CREATE TABLE IF NOT EXISTS encomendas (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      descricao TEXT,
      aluno TEXT,
      numero_aluno TEXT,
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

  db.run(`ALTER TABLE encomendas ADD COLUMN numero_aluno TEXT`, (err) => {
    if (err && !err.message.includes('duplicate column name')) {
      console.error('Erro ao adicionar numero_aluno às encomendas:', err.message);
    }
  });


  // -------------------------------
  // TABELA: notificações
  // -------------------------------
  db.run(`
    CREATE TABLE IF NOT EXISTS notificacoes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      aluno TEXT,
      mensagem TEXT
    )
  `);


  // ===============================
  // UTILIZADORES INICIAIS
  // ===============================
  // Estes utilizadores já entram confirmados porque são contas de teste/base.

  db.run(`
    INSERT OR IGNORE INTO utilizadores
    (id, nome, numero_aluno, email, password, tipo, confirmado, token_confirmacao)
    VALUES
    (1, 'admin', NULL, NULL, '1234', 'admin', 1, NULL)
  `);

  db.run(`
    INSERT OR IGNORE INTO utilizadores
    (id, nome, numero_aluno, email, password, tipo, confirmado, token_confirmacao)
    VALUES
    (2, 'antonieta', NULL, NULL, '1234', 'funcionario', 1, NULL)
  `);

  db.run(`
    INSERT OR IGNORE INTO utilizadores
    (id, nome, numero_aluno, email, password, tipo, confirmado, token_confirmacao)
    VALUES
    (3, 'joao', '52393', NULL, '1234', 'aluno', 1, NULL)
  `);

  db.run(`
    INSERT OR IGNORE INTO utilizadores
    (id, nome, numero_aluno, email, password, tipo, confirmado, token_confirmacao)
    VALUES
    (5, 'antonieta', '52394', NULL, '1234', 'aluno', 1, NULL)
  `);

  db.run(`
    INSERT OR IGNORE INTO utilizadores
    (id, nome, numero_aluno, email, password, tipo, confirmado, token_confirmacao)
    VALUES
    (4, 'estafeta1', NULL, NULL, '1234', 'estafeta', 1, NULL)
  `);

});


// ===============================
// EXPORTAÇÃO DA BASE DE DADOS
// ===============================

module.exports = db;