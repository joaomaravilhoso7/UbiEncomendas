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
  // Guarda os utilizadores do sistema:
  // admin, alunos e estafetas.
  // O numero_aluno é usado apenas para alunos.
  db.run(`
    CREATE TABLE IF NOT EXISTS utilizadores (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nome TEXT,
      numero_aluno TEXT UNIQUE,
      password TEXT,
      tipo TEXT
    )
  `);

  // Garante compatibilidade com bases antigas
  // Caso a tabela utilizadores já existisse sem numero_aluno
  db.run(`ALTER TABLE utilizadores ADD COLUMN numero_aluno TEXT`, (err) => {
    if (err && !err.message.includes('duplicate column name')) {
      console.error('Erro ao adicionar numero_aluno aos utilizadores:', err.message);
    }
  });


  // -------------------------------
  // TABELA: encomendas
  // -------------------------------
  // Guarda todas as encomendas registadas.
  // Também guarda o QR Code e as datas dos estados.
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

  // Garante compatibilidade com bases antigas
  // Caso a tabela encomendas já existisse sem numero_aluno
  db.run(`ALTER TABLE encomendas ADD COLUMN numero_aluno TEXT`, (err) => {
    if (err && !err.message.includes('duplicate column name')) {
      console.error('Erro ao adicionar numero_aluno às encomendas:', err.message);
    }
  });


  // -------------------------------
  // TABELA: notificações
  // -------------------------------
  // Guarda mensagens enviadas aos alunos.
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

  // Administrador
  db.run(`
    INSERT OR IGNORE INTO utilizadores (id, nome, numero_aluno, password, tipo)
    VALUES (1, 'admin', NULL, '1234', 'admin')
  `);

  // Funcionário
  db.run(`
    INSERT OR IGNORE INTO utilizadores (id, nome, numero_aluno, password, tipo)
    VALUES (2, 'antonieta', NULL, '1234', 'funcionario')
  `);

  // Aluno de teste
  db.run(`
    INSERT OR IGNORE INTO utilizadores (id, nome, numero_aluno, password, tipo)
    VALUES (3, 'joao', '52393', '1234', 'aluno')
  `);

  // Outro aluno de teste
  db.run(`
    INSERT OR IGNORE INTO utilizadores (id, nome, numero_aluno, password, tipo)
    VALUES (5, 'antonieta', '52394', '1234', 'aluno')
  `);

  // Estafeta
  db.run(`
    INSERT OR IGNORE INTO utilizadores (id, nome, numero_aluno, password, tipo)
    VALUES (4, 'estafeta1', NULL, '1234', 'estafeta')
  `);

});


// ===============================
// EXPORTAÇÃO DA BASE DE DADOS
// ===============================

// Exporta a ligação para ser usada no server.js
module.exports = db;