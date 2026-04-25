const Database = require('better-sqlite3');
const db = new Database('./database/ubiencomendas.db');

/* =========================
   LIGAÇÃO À BASE DE DADOS
========================= */

const dbPath = path.join(__dirname, 'ubiencomendas.db');

const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Erro ao ligar à base de dados:', err.message);
  } else {
    console.log('Ligado à base de dados SQLite.');
  }
});

/* =========================
   CRIAÇÃO DAS TABELAS
========================= */

db.serialize(() => {
  // Tabela das encomendas
  db.run(`
    CREATE TABLE IF NOT EXISTS encomendas (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      descricao TEXT NOT NULL,
      aluno TEXT NOT NULL,
      estado TEXT NOT NULL DEFAULT 'Registada',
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

  /* =========================
     ATUALIZAÇÃO DA TABELA ENCOMENDAS
     Caso a tabela já exista, adiciona colunas em falta
  ========================= */

  db.all("PRAGMA table_info(encomendas)", [], (err, rows) => {
    if (!err) {
      const colunas = rows.map(coluna => coluna.name);

      if (!colunas.includes('estado')) {
        db.run("ALTER TABLE encomendas ADD COLUMN estado TEXT NOT NULL DEFAULT 'Registada'");
      }

      if (!colunas.includes('qr')) {
        db.run("ALTER TABLE encomendas ADD COLUMN qr TEXT");
      }

      if (!colunas.includes('codigo_qr')) {
        db.run("ALTER TABLE encomendas ADD COLUMN codigo_qr TEXT");
      }

      if (!colunas.includes('data_criacao')) {
        db.run("ALTER TABLE encomendas ADD COLUMN data_criacao TEXT");
      }

      if (!colunas.includes('data_atualizacao')) {
        db.run("ALTER TABLE encomendas ADD COLUMN data_atualizacao TEXT");
      }

      if (!colunas.includes('data_rececao')) {
        db.run("ALTER TABLE encomendas ADD COLUMN data_rececao TEXT");
      }

      if (!colunas.includes('data_disponivel')) {
        db.run("ALTER TABLE encomendas ADD COLUMN data_disponivel TEXT");
      }

      if (!colunas.includes('data_levantamento')) {
        db.run("ALTER TABLE encomendas ADD COLUMN data_levantamento TEXT");
      }

      if (!colunas.includes('data_entrega')) {
        db.run("ALTER TABLE encomendas ADD COLUMN data_entrega TEXT");
      }

      if (!colunas.includes('tipo_entrega')) {
        db.run("ALTER TABLE encomendas ADD COLUMN tipo_entrega TEXT");
      }
    }
  });

  // Tabela das notificações
  db.run(`
    CREATE TABLE IF NOT EXISTS notificacoes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      aluno TEXT NOT NULL,
      mensagem TEXT NOT NULL,
      lida INTEGER NOT NULL DEFAULT 0
    )
  `);

  // Tabela dos utilizadores
  db.run(`
    CREATE TABLE IF NOT EXISTS utilizadores (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nome TEXT NOT NULL UNIQUE,
      password TEXT NOT NULL,
      tipo TEXT NOT NULL
    )
  `);

  /* =========================
     UTILIZADORES DE TESTE
  ========================= */

  db.run(`
    INSERT OR IGNORE INTO utilizadores (nome, password, tipo)
    VALUES
      ('admin', '1234', 'admin'),
      ('antonieta', '1234', 'aluno'),
      ('estafeta1', '1234', 'estafeta')
  `);
});

/* =========================
   EXPORTAÇÃO DA BASE DE DADOS
========================= */

module.exports = db;