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

// Adiciona uma coluna a uma tabela, caso ainda não exista.
// Isto evita erros quando a base de dados já foi criada anteriormente.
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

  // -------------------------------
  // TABELA: utilizadores
  // -------------------------------
  // Guarda todos os utilizadores do sistema.
  // Tipos possíveis: admin, aluno, estafeta, funcionario.
  // Os alunos têm número de aluno e podem confirmar conta por email.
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

  // Compatibilidade com bases de dados antigas
  adicionarColuna('utilizadores', 'numero_aluno', 'TEXT');
  adicionarColuna('utilizadores', 'email', 'TEXT');
  adicionarColuna('utilizadores', 'confirmado', 'INTEGER DEFAULT 0');
  adicionarColuna('utilizadores', 'token_confirmacao', 'TEXT');


  // -------------------------------
  // TABELA: encomendas
  // -------------------------------
  // Guarda as encomendas registadas, o QR Code e as datas de alteração de estado.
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

  // Compatibilidade com bases de dados antigas
  adicionarColuna('encomendas', 'numero_aluno', 'TEXT');


  // -------------------------------
  // TABELA: notificacoes
  // -------------------------------
  // Guarda notificações associadas ao aluno.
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
  // Estas contas ficam confirmadas automaticamente porque são contas base/teste.

  // Administrador
  db.run(`
    INSERT OR IGNORE INTO utilizadores
    (id, nome, numero_aluno, email, password, tipo, confirmado, token_confirmacao)
    VALUES
    (1, 'admin', NULL, NULL, '1234', 'admin', 1, NULL)
  `);

  // Funcionário
  db.run(`
    INSERT OR IGNORE INTO utilizadores
    (id, nome, numero_aluno, email, password, tipo, confirmado, token_confirmacao)
    VALUES
    (2, 'antonieta', NULL, NULL, '1234', 'funcionario', 1, NULL)
  `);

  // Aluno de teste
  db.run(`
    INSERT OR IGNORE INTO utilizadores
    (id, nome, numero_aluno, email, password, tipo, confirmado, token_confirmacao)
    VALUES
    (3, 'joao', '52393', NULL, '1234', 'aluno', 1, NULL)
  `);

  // Outro aluno de teste
  db.run(`
    INSERT OR IGNORE INTO utilizadores
    (id, nome, numero_aluno, email, password, tipo, confirmado, token_confirmacao)
    VALUES
    (5, 'antonieta', '52394', NULL, '1234', 'aluno', 1, NULL)
  `);

  // Estafeta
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

// Permite usar esta ligação à base de dados no server.js
module.exports = db;