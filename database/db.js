// ===============================
// IMPORTAÇÃO DE MÓDULOS
// ===============================

// Biblioteca SQLite
const sqlite3 = require('sqlite3').verbose();

// Biblioteca para trabalhar com caminhos de ficheiros
const path = require('path');

// Biblioteca para encriptar passwords
const bcrypt = require('bcrypt');


// ===============================
// CONFIGURAÇÃO DA BASE DE DADOS
// ===============================

// No Render usa a variável DB_PATH.
// Localmente usa o ficheiro ubiencomendas.db dentro da pasta database.
const dbPath = process.env.DB_PATH || path.join(__dirname, 'ubiencomendas.db');

// Cria ou abre a base de dados SQLite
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

// Adiciona uma coluna a uma tabela caso ainda não exista
function adicionarColuna(tabela, coluna, tipo) {
  db.run(`ALTER TABLE ${tabela} ADD COLUMN ${coluna} ${tipo}`, (err) => {
    if (err && !err.message.includes('duplicate column name')) {
      console.error(
        `Erro ao adicionar coluna ${coluna} em ${tabela}:`,
        err.message
      );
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
      token_confirmacao TEXT
    )
  `);

  // Compatibilidade com versões antigas
  adicionarColuna('utilizadores', 'numero_aluno', 'TEXT');
  adicionarColuna('utilizadores', 'email', 'TEXT');
  adicionarColuna('utilizadores', 'confirmado', 'INTEGER DEFAULT 0');
  adicionarColuna('utilizadores', 'token_confirmacao', 'TEXT');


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
  // CRIAR UTILIZADORES INICIAIS
  // ===============================

  async function criarUtilizadoresIniciais() {

    // Password protegida
    const passwordHash = await bcrypt.hash('1234', 10);

    // -------------------------------
    // ADMIN
    // -------------------------------

    db.run(`
      INSERT OR IGNORE INTO utilizadores
      (id, nome, numero_aluno, email, password, tipo, confirmado, token_confirmacao)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      1,
      'admin',
      null,
      null,
      passwordHash,
      'admin',
      1,
      null
    ]);


    // -------------------------------
    // FUNCIONÁRIO
    // -------------------------------

    db.run(`
      INSERT OR IGNORE INTO utilizadores
      (id, nome, numero_aluno, email, password, tipo, confirmado, token_confirmacao)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      2,
      'antonieta',
      null,
      null,
      passwordHash,
      'funcionario',
      1,
      null
    ]);


    // -------------------------------
    // ALUNO TESTE
    // -------------------------------

    db.run(`
      INSERT OR IGNORE INTO utilizadores
      (id, nome, numero_aluno, email, password, tipo, confirmado, token_confirmacao)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      3,
      'joao',
      '52393',
      null,
      passwordHash,
      'aluno',
      1,
      null
    ]);


    // -------------------------------
    // OUTRO ALUNO TESTE
    // -------------------------------

    db.run(`
      INSERT OR IGNORE INTO utilizadores
      (id, nome, numero_aluno, email, password, tipo, confirmado, token_confirmacao)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      5,
      'antonieta',
      '52394',
      null,
      passwordHash,
      'aluno',
      1,
      null
    ]);


    // -------------------------------
    // ESTAFETA
    // -------------------------------

    db.run(`
      INSERT OR IGNORE INTO utilizadores
      (id, nome, numero_aluno, email, password, tipo, confirmado, token_confirmacao)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      4,
      'estafeta1',
      null,
      null,
      passwordHash,
      'estafeta',
      1,
      null
    ]);

    console.log('Utilizadores iniciais verificados.');
  }

  // Executa criação dos utilizadores iniciais
  criarUtilizadoresIniciais();

});


// ===============================
// EXPORTAÇÃO DA BASE DE DADOS
// ===============================

module.exports = db;