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

  db.run(`
    CREATE UNIQUE INDEX IF NOT EXISTS idx_utilizadores_email_unico
    ON utilizadores (lower(trim(email)))
    WHERE email IS NOT NULL AND length(trim(email)) > 0
  `, (erro) => {
    if (erro) {
      console.error('Falha ao criar o índice único de email:', erro.message);
      process.exit(1);
    }
  });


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
    const contas = [
      [1, 'admin', null, 'admin', 'ADMIN_PASSWORD'],
      [2, 'antonieta', null, 'funcionario', 'FUNCIONARIO_PASSWORD'],
      [3, 'joao', '52393', 'aluno', 'ALUNO_DEMO_PASSWORD'],
      [5, 'antonieta', '52394', 'aluno', 'ALUNO_DEMO_PASSWORD'],
      [4, 'estafeta1', null, 'estafeta', 'ESTAFETA_PASSWORD']
    ];

    const noRailway = Boolean(process.env.RAILWAY_ENVIRONMENT_ID);

    if (noRailway) {
      for (const variavel of new Set(contas.map(conta => conta[4]))) {
        const password = process.env[variavel];
        if (!password || password.trim().length < 12 ||
            Buffer.byteLength(password, 'utf8') > 72) {
          throw new Error(`Configura ${variavel} com pelo menos 12 caracteres e até 72 bytes.`);
        }
      }
    }

    for (const [id, nome, numeroAluno, tipo, variavel] of contas) {
      const password = process.env[variavel] || '1234';
      const conta = await new Promise((resolve, reject) => {
        db.get(
          `SELECT id, password FROM utilizadores
           WHERE nome = ? AND tipo = ? AND numero_aluno IS ? AND email IS NULL`,
          [nome, tipo, numeroAluno],
          (erro, linha) => erro ? reject(erro) : resolve(linha)
        );
      });

      if (conta && (!noRailway || !(await bcrypt.compare('1234', conta.password)))) {
        continue;
      }

      const hash = await bcrypt.hash(password, 10);
      await new Promise((resolve, reject) => {
        const concluir = erro => erro ? reject(erro) : resolve();

        if (conta) {
          db.run(
            `UPDATE utilizadores
             SET password = ?, token_recuperacao = NULL, token_recuperacao_expira = NULL
             WHERE id = ? AND password = ?`,
            [hash, conta.id, conta.password],
            concluir
          );
        } else {
          db.run(
            `INSERT INTO utilizadores (id, nome, numero_aluno, password, tipo, confirmado)
             VALUES (?, ?, ?, ?, ?, 1)`,
            [id, nome, numeroAluno, hash, tipo],
            concluir
          );
        }
      });
    }

    console.log('Utilizadores iniciais verificados.');
  }

  criarUtilizadoresIniciais().catch(erro => {
    console.error('Falha ao preparar utilizadores iniciais:', erro.message);
    process.exit(1);
  });

});


// ===============================
// EXPORTAÇÃO DA BASE DE DADOS
// ===============================

module.exports = db;