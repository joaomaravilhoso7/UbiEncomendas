// Importa a biblioteca SQLite
const sqlite3 = require('sqlite3').verbose();

// Permite trabalhar com caminhos de ficheiros
const path = require('path');


// ===============================
// DEFINIR CAMINHO DA BASE DE DADOS
// ===============================

// Usa variável de ambiente (ex: Render) ou cria localmente
const dbPath = process.env.DB_PATH || path.join(__dirname, 'ubiencomendas.db');


// ===============================
// LIGAÇÃO À BASE DE DADOS
// ===============================

// Cria/abre a base de dados SQLite
const db = new sqlite3.Database(dbPath, (err) => {

  // Caso exista erro
  if (err) {
    console.error('Erro ao ligar à base de dados:', err.message);

  } else {
    console.log('Ligado à base de dados SQLite.');
  }
});


// ===============================
// CRIAÇÃO DE TABELAS
// ===============================

// Garante que as operações são executadas em sequência
db.serialize(() => {

  // -------- TABELA UTILIZADORES --------
  db.run(`
    CREATE TABLE IF NOT EXISTS utilizadores (
      id INTEGER PRIMARY KEY AUTOINCREMENT, // ID único
      nome TEXT,        // nome do utilizador
      password TEXT,    // password
      tipo TEXT         // tipo: admin, aluno, estafeta
    )
  `);


  // -------- TABELA ENCOMENDAS --------
  db.run(`
    CREATE TABLE IF NOT EXISTS encomendas (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      descricao TEXT,          // descrição da encomenda
      aluno TEXT,              // nome do aluno
      estado TEXT,             // estado da encomenda
      qr TEXT,                 // imagem QR (base64)
      codigo_qr TEXT,          // código do QR
      data_criacao TEXT,       // data de criação
      data_atualizacao TEXT,   // última atualização
      data_rececao TEXT,       // data de entrada
      data_disponivel TEXT,    // quando ficou disponível
      data_levantamento TEXT,  // quando foi levantada
      data_entrega TEXT,       // quando foi entregue
      tipo_entrega TEXT        // admin ou estafeta
    )
  `);


  // -------- TABELA NOTIFICAÇÕES --------
  db.run(`
    CREATE TABLE IF NOT EXISTS notificacoes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      aluno TEXT,      // aluno associado
      mensagem TEXT    // mensagem da notificação
    )
  `);


  // ===============================
  // UTILIZADORES INICIAIS
  // ===============================

  // Inserir admin (só cria se não existir)
  db.run(`
    INSERT OR IGNORE INTO utilizadores (id, nome, password, tipo)
    VALUES (1, 'admin', '1234', 'admin')
  `);

  // Funcionário (atenção: tipo diferente)
  db.run(`
    INSERT OR IGNORE INTO utilizadores (id, nome, password, tipo)
    VALUES (2, 'antonieta', '1234', 'funcionario')
  `);

  // Aluno
  db.run(`
    INSERT OR IGNORE INTO utilizadores (id, nome, password, tipo)
    VALUES (3, 'joao', '1234', 'aluno')
  `);

  // Estafeta
  db.run(`
    INSERT OR IGNORE INTO utilizadores (id, nome, password, tipo)
    VALUES (4, 'estafeta1', '1234', 'estafeta')
  `);

});


// Exporta a base de dados para usar noutros ficheiros
module.exports = db;