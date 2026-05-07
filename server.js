// ===============================
// IMPORTAÇÃO DE MÓDULOS
// ===============================

// Framework para criar o servidor
const express = require('express');

// Ligação à base de dados SQLite
const db = require('./database/db');

// Biblioteca para gerar QR Codes
const QRCode = require('qrcode');

// Biblioteca para enviar emails
const nodemailer = require('nodemailer');

// Biblioteca para gerar tokens de confirmação
const crypto = require('crypto');


// ===============================
// CONFIGURAÇÃO DO SERVIDOR
// ===============================

const app = express();

// No Render usa process.env.PORT; localmente usa 3000
const port = process.env.PORT || 3000;


// ===============================
// MIDDLEWARES
// ===============================

// Serve os ficheiros da pasta public
app.use(express.static('public'));

// Permite receber JSON nos pedidos
app.use(express.json());


// ===============================
// FUNÇÕES AUXILIARES
// ===============================

// Devolve a data e hora atual em formato português
function agora() {
  return new Date().toLocaleString('pt-PT');
}


// ===============================
// CONFIGURAÇÃO DO EMAIL
// ===============================

// Usa as variáveis configuradas no Render:
// EMAIL_USER e EMAIL_PASS
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});


// ===============================
// ROTAS - REGISTO E CONFIRMAÇÃO
// ===============================

// Criar conta de aluno
app.post('/api/registar', (req, res) => {
  const { nome, numero_aluno, email, password } = req.body;

  if (!nome || !numero_aluno || !email || !password) {
    return res.status(400).json({
      erro: 'Nome, número de aluno, email e password são obrigatórios.'
    });
  }

  const token = crypto.randomBytes(32).toString('hex');

  db.run(
    `INSERT INTO utilizadores
    (nome, numero_aluno, email, password, tipo, confirmado, token_confirmacao)
    VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [nome, numero_aluno, email, password, 'aluno', 0, token],
    async function (err) {
      if (err) {
        return res.status(400).json({
          erro: 'Já existe uma conta com esse número de aluno ou email.'
        });
      }

      const baseUrl = process.env.BASE_URL || `http://localhost:${port}`;
      const linkConfirmacao = `${baseUrl}/confirmar/${token}`;

      try {
        await transporter.sendMail({
          from: `"UbiEncomendas" <${process.env.EMAIL_USER}>`,
          to: email,
          subject: 'Confirmação da conta UbiEncomendas',
          html: `
            <h2>Bem-vindo ao UbiEncomendas</h2>
            <p>Olá ${nome},</p>
            <p>A tua conta foi criada com sucesso.</p>
            <p>Para ativares a conta, clica no link abaixo:</p>
            <p>
              <a href="${linkConfirmacao}">Confirmar conta</a>
            </p>
            <p>Se não foste tu a criar esta conta, ignora este email.</p>
          `
        });

        res.json({
          mensagem: 'Conta criada com sucesso. Verifica o teu email para confirmar a conta.'
        });
      } catch (error) {
        console.error('Erro ao enviar email:', error.message);

        res.status(500).json({
          erro: 'Conta criada, mas não foi possível enviar o email de confirmação.'
        });
      }
    }
  );
});


// Confirmar conta através do token enviado por email
app.get('/confirmar/:token', (req, res) => {
  const { token } = req.params;

  db.get(
    'SELECT * FROM utilizadores WHERE token_confirmacao = ?',
    [token],
    (err, utilizador) => {
      if (err) {
        return res.status(500).send('Erro ao confirmar conta.');
      }

      if (!utilizador) {
        return res.status(400).send('Token inválido ou conta já confirmada.');
      }

      db.run(
        'UPDATE utilizadores SET confirmado = 1, token_confirmacao = NULL WHERE id = ?',
        [utilizador.id],
        (erroUpdate) => {
          if (erroUpdate) {
            return res.status(500).send('Erro ao ativar conta.');
          }

          res.send(`
            <h1>Conta confirmada com sucesso!</h1>
            <p>Já podes iniciar sessão no UbiEncomendas.</p>
            <a href="/login.html">Ir para login</a>
          `);
        }
      );
    }
  );
});


// ===============================
// ROTAS - ENCOMENDAS
// ===============================

// Listar todas as encomendas
app.get('/api/encomendas', (req, res) => {
  db.all('SELECT * FROM encomendas ORDER BY id DESC', [], (err, rows) => {
    if (err) {
      return res.status(500).json({ erro: err.message });
    }

    res.json(rows);
  });
});


// Listar encomendas de um aluno específico
app.get('/api/encomendas/aluno/:nome', (req, res) => {
  const { nome } = req.params;

  db.all(
    'SELECT * FROM encomendas WHERE aluno = ? ORDER BY id DESC',
    [nome],
    (err, rows) => {
      if (err) {
        return res.status(500).json({ erro: err.message });
      }

      res.json(rows);
    }
  );
});


// Criar nova encomenda
app.post('/api/encomendas', async (req, res) => {
  const { descricao, aluno, numero_aluno, tipo_entrega } = req.body;

  if (!descricao || !aluno || !numero_aluno || !tipo_entrega) {
    return res.status(400).json({
      erro: 'Descrição, aluno, número do aluno e tipo de entrega são obrigatórios.'
    });
  }

  // Verifica se o aluno existe e se a conta está confirmada
  db.get(
    `SELECT * FROM utilizadores
     WHERE nome = ? AND numero_aluno = ? AND tipo = ? AND confirmado = 1`,
    [aluno, numero_aluno, 'aluno'],
    async (err, utilizador) => {
      if (err) {
        return res.status(500).json({ erro: err.message });
      }

      if (!utilizador) {
        return res.status(400).json({
          erro: 'Aluno não encontrado ou conta ainda não confirmada.'
        });
      }

      try {
        const codigo = `${descricao}-${aluno}-${numero_aluno}-${Date.now()}`;
        const qr = await QRCode.toDataURL(codigo);
        const dataAtual = agora();

        db.run(
          `INSERT INTO encomendas
          (descricao, aluno, numero_aluno, estado, qr, codigo_qr, data_criacao, data_atualizacao, data_rececao, tipo_entrega)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            descricao,
            aluno,
            numero_aluno,
            'Registada',
            qr,
            codigo,
            dataAtual,
            dataAtual,
            dataAtual,
            tipo_entrega
          ],
          function (err) {
            if (err) {
              return res.status(500).json({ erro: err.message });
            }

            res.json({
              id: this.lastID,
              descricao,
              aluno,
              numero_aluno,
              estado: 'Registada',
              qr,
              codigo_qr: codigo,
              data_criacao: dataAtual,
              data_atualizacao: dataAtual,
              data_rececao: dataAtual,
              tipo_entrega
            });
          }
        );
      } catch (error) {
        res.status(500).json({ erro: error.message });
      }
    }
  );
});


// Atualizar estado de uma encomenda
app.put('/api/encomendas/:id', (req, res) => {
  const { id } = req.params;
  const { estado } = req.body;

  if (!estado) {
    return res.status(400).json({ erro: 'O estado é obrigatório.' });
  }

  const dataAtual = agora();

  db.get('SELECT * FROM encomendas WHERE id = ?', [id], (erroBusca, encomenda) => {
    if (erroBusca) {
      return res.status(500).json({ erro: erroBusca.message });
    }

    if (!encomenda) {
      return res.status(404).json({ erro: 'Encomenda não encontrada.' });
    }

    let query = 'UPDATE encomendas SET estado = ?, data_atualizacao = ?';
    const params = [estado, dataAtual];

    if (estado === 'Disponível para levantamento') {
      query += ', data_disponivel = ?';
      params.push(dataAtual);
    }

    if (estado === 'Levantada') {
      query += ', data_levantamento = ?';
      params.push(dataAtual);
    }

    if (estado === 'Entregue') {
      query += ', data_entrega = ?';
      params.push(dataAtual);
    }

    query += ' WHERE id = ?';
    params.push(id);

    db.run(query, params, function (err) {
      if (err) {
        return res.status(500).json({ erro: err.message });
      }

      // Notificações automáticas por estado
      if (estado === 'Disponível para levantamento') {
        db.run(
          'INSERT INTO notificacoes (aluno, mensagem) VALUES (?, ?)',
          [encomenda.aluno, 'A tua encomenda está disponível para levantamento.']
        );
      }

      if (estado === 'Levantada') {
        db.run(
          'INSERT INTO notificacoes (aluno, mensagem) VALUES (?, ?)',
          [encomenda.aluno, 'A tua encomenda foi levantada com sucesso.']
        );
      }

      if (estado === 'Entregue') {
        db.run(
          'INSERT INTO notificacoes (aluno, mensagem) VALUES (?, ?)',
          [encomenda.aluno, 'A tua encomenda foi entregue com sucesso.']
        );
      }

      res.json({ mensagem: 'Estado atualizado com sucesso.' });
    });
  });
});


// Apagar uma encomenda
app.delete('/api/encomendas/:id', (req, res) => {
  const { id } = req.params;

  db.run('DELETE FROM encomendas WHERE id = ?', [id], function (err) {
    if (err) {
      return res.status(500).json({ erro: err.message });
    }

    res.json({ mensagem: 'Encomenda apagada com sucesso.' });
  });
});


// ===============================
// ROTAS - QR CODE
// ===============================

// Validar uma encomenda através do QR Code
app.post('/api/validar', (req, res) => {
  const { codigo } = req.body;

  if (!codigo) {
    return res.status(400).json({ erro: 'Código é obrigatório.' });
  }

  db.get(
    'SELECT * FROM encomendas WHERE codigo_qr = ?',
    [codigo],
    (err, encomenda) => {
      if (err) {
        return res.status(500).json({ erro: err.message });
      }

      if (!encomenda) {
        return res.status(404).json({ erro: 'Encomenda não encontrada.' });
      }

      if (encomenda.estado === 'Levantada' || encomenda.estado === 'Entregue') {
        return res.status(400).json({ erro: 'Esta encomenda já foi validada.' });
      }

      const dataAtual = agora();

      db.run(
        'UPDATE encomendas SET estado = ?, data_atualizacao = ?, data_levantamento = ? WHERE id = ?',
        ['Levantada', dataAtual, dataAtual, encomenda.id],
        function (erro2) {
          if (erro2) {
            return res.status(500).json({ erro: erro2.message });
          }

          db.run(
            'INSERT INTO notificacoes (aluno, mensagem) VALUES (?, ?)',
            [encomenda.aluno, 'A tua encomenda foi levantada com sucesso.']
          );

          res.json({
            mensagem: 'Encomenda validada com sucesso.',
            encomenda: {
              descricao: encomenda.descricao,
              aluno: encomenda.aluno,
              numero_aluno: encomenda.numero_aluno,
              estadoAnterior: encomenda.estado,
              novoEstado: 'Levantada',
              dataLevantamento: dataAtual
            }
          });
        }
      );
    }
  );
});


// ===============================
// ROTAS - NOTIFICAÇÕES
// ===============================

// Listar notificações de um aluno
app.get('/api/notificacoes/:aluno', (req, res) => {
  const { aluno } = req.params;

  db.all(
    'SELECT * FROM notificacoes WHERE aluno = ? ORDER BY id DESC',
    [aluno],
    (err, rows) => {
      if (err) {
        return res.status(500).json({ erro: err.message });
      }

      res.json(rows);
    }
  );
});


// ===============================
// ROTAS - AUTENTICAÇÃO
// ===============================

// Login com nome ou email
app.post('/api/login', (req, res) => {
  const { nome, password } = req.body;

  if (!nome || !password) {
    return res.status(400).json({
      erro: 'Nome/email e password são obrigatórios.'
    });
  }

  db.get(
    'SELECT * FROM utilizadores WHERE (nome = ? OR email = ?) AND password = ?',
    [nome, nome, password],
    (err, utilizador) => {
      if (err) {
        return res.status(500).json({ erro: err.message });
      }

      if (!utilizador) {
        return res.status(401).json({ erro: 'Credenciais inválidas.' });
      }

      if (utilizador.tipo === 'aluno' && utilizador.confirmado !== 1) {
        return res.status(403).json({
          erro: 'Conta ainda não confirmada. Verifica o teu email.'
        });
      }

      res.json({
        mensagem: 'Login com sucesso.',
        utilizador: {
          id: utilizador.id,
          nome: utilizador.nome,
          numero_aluno: utilizador.numero_aluno,
          email: utilizador.email,
          tipo: utilizador.tipo
        }
      });
    }
  );
});
// ===============================
// ROTAS - UTILIZADORES
// ===============================

// Listar todos os utilizadores registados
app.get('/api/utilizadores', (req, res) => {
  db.all(
    'SELECT id, nome, numero_aluno, email, tipo, confirmado FROM utilizadores ORDER BY id DESC',
    [],
    (err, rows) => {
      if (err) return res.status(500).json({ erro: err.message });

      res.json(rows);
    }
  );
});


// ===============================
// INICIALIZAÇÃO DO SERVIDOR
// ===============================

app.listen(port, () => {
  console.log(`Servidor a correr na porta ${port}`);
});