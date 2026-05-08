// ===============================
// IMPORTAÇÃO DE MÓDULOS
// ===============================

const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const bcrypt = require('bcrypt');


// ===============================
// CONFIGURAÇÃO DA BASE DE DADOS
// ===============================

const dbPath = process.env.DB_PATH || path.join(__dirname, 'ubiencomendas.db');

const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Erro ao ligar à base de dados:', err.message);
  } else {
    console.log('Ligado à base de dados SQLite.');
  }
});


// ===============================
// FUNÇÃO AUXILIAR
// ===============================

function adicionarColuna(tabela, coluna, tipo) {
  db.run(`ALTER TABLE ${tabela} ADD COLUMN ${coluna} ${tipo}`, (err) => {
    if (err && !err.message.includes('duplicate column name')) {
      console.error(`Erro ao adicionar coluna ${coluna} em ${tabela}:`, err.message);
    }
  });
}


// ===============================
// CRIAÇÃO DAS TABELAS
// ===============================

db.serialize(() => {

  // ===============================
  // TABELA: UTILIZADORES
  // ===============================

  db.run(`
    CREATE TABLE IF NOT EXISTS utilizadores (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nome TEXT,
      numero_aluno TEXT,
      email TEXT,
      password TEXT,
      tipo TEXT,
      confirmado INTEGER DEFAULT 0,
      token_confirmacao TEXT,
      token_recuperacao TEXT,
      token_recuperacao_expira INTEGER
    )
  `);

  // Compatibilidade com bases de dados antigas
  adicionarColuna('utilizadores', 'numero_aluno', 'TEXT');
  adicionarColuna('utilizadores', 'email', 'TEXT');
  adicionarColuna('utilizadores', 'confirmado', 'INTEGER DEFAULT 0');
  adicionarColuna('utilizadores', 'token_confirmacao', 'TEXT');
  adicionarColuna('utilizadores', 'token_recuperacao', 'TEXT');
  adicionarColuna('utilizadores', 'token_recuperacao_expira', 'INTEGER');


  // ===============================
  // TABELA: ENCOMENDAS
  // ===============================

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

  adicionarColuna('encomendas', 'numero_aluno', 'TEXT');


  // ===============================
  // TABELA: NOTIFICAÇÕES
  // ===============================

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

  async function criarUtilizadoresIniciais() {
    const passwordHash = await bcrypt.hash('1234', 10);

    db.run(`
      INSERT OR IGNORE INTO utilizadores
      (id, nome, numero_aluno, email, password, tipo, confirmado, token_confirmacao, token_recuperacao, token_recuperacao_expira)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [1, 'admin', null, null, passwordHash, 'admin', 1, null, null, null]);

    db.run(`
      INSERT OR IGNORE INTO utilizadores
      (id, nome, numero_aluno, email, password, tipo, confirmado, token_confirmacao, token_recuperacao, token_recuperacao_expira)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [2, 'antonieta', null, null, passwordHash, 'funcionario', 1, null, null, null]);

    db.run(`
      INSERT OR IGNORE INTO utilizadores
      (id, nome, numero_aluno, email, password, tipo, confirmado, token_confirmacao, token_recuperacao, token_recuperacao_expira)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [3, 'joao', '52393', null, passwordHash, 'aluno', 1, null, null, null]);

    db.run(`
      INSERT OR IGNORE INTO utilizadores
      (id, nome, numero_aluno, email, password, tipo, confirmado, token_confirmacao, token_recuperacao, token_recuperacao_expira)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [5, 'antonieta', '52394', null, passwordHash, 'aluno', 1, null, null, null]);

    db.run(`
      INSERT OR IGNORE INTO utilizadores
      (id, nome, numero_aluno, email, password, tipo, confirmado, token_confirmacao, token_recuperacao, token_recuperacao_expira)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [4, 'estafeta1', null, null, passwordHash, 'estafeta', 1, null, null, null]);

    console.log('Utilizadores iniciais verificados.');
  }

  criarUtilizadoresIniciais();

});


// ===============================
// EXPORTAÇÃO DA BASE DE DADOS
// ===============================

module.exports = db;