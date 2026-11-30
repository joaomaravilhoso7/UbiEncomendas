// ===============================
// IMPORTAÇÃO DE MÓDULOS
// ===============================

const express = require('express');
const db = require('./database/db');
const QRCode = require('qrcode');
const crypto = require('crypto');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');


// ===============================
// CONFIGURAÇÃO DO SERVIDOR
// ===============================

const app = express();
const port = process.env.PORT || 3000;


// ===============================
// MIDDLEWARES
// ===============================

app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false
  })
);

// Serve os ficheiros da pasta public
app.use(express.static('public'));

// Permite receber JSON
app.use(express.json());


// ===============================
// LIMITADORES
// ===============================

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: {
    erro: 'Demasiadas tentativas de login. Tenta novamente dentro de alguns minutos.'
  }
});

const registoLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: {
    erro: 'Demasiadas tentativas de registo. Tenta novamente mais tarde.'
  }
});

const recuperarPasswordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: {
    erro: 'Demasiadas tentativas de recuperação. Tenta novamente mais tarde.'
  }
});


// ===============================
// FUNÇÕES AUXILIARES
// ===============================

function agora() {
  return new Date().toLocaleString('pt-PT');
}

function gerarToken(utilizador) {
  return jwt.sign(
    {
      id: utilizador.id,
      nome: utilizador.nome,
      email: utilizador.email,
      tipo: utilizador.tipo
    },
    process.env.JWT_SECRET,
    { expiresIn: '2h' }
  );
}


// ===============================
// AUTENTICAÇÃO JWT
// ===============================

function autenticarToken(req, res, next) {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({
      erro: 'Acesso negado. Token em falta.'
    });
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, utilizador) => {
    if (err) {
      return res.status(403).json({
        erro: 'Token inválido ou expirado.'
      });
    }

    req.utilizador = utilizador;
    next();
  });
}

function apenasAdmin(req, res, next) {
  if (!req.utilizador || req.utilizador.tipo !== 'admin') {
    return res.status(403).json({
      erro: 'Acesso negado. Apenas administradores podem aceder.'
    });
  }

  next();
}


// ===============================
// CONFIGURAÇÃO DO EMAIL
// ===============================

async function enviarEmail({ to, subject, html }) {
  const apiKey = process.env.BREVO_API_KEY;
  const sender = process.env.BREVO_SENDER_EMAIL;

  if (!apiKey || !sender) {
    throw new Error('Configura BREVO_API_KEY e BREVO_SENDER_EMAIL.');
  }

  const resposta = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      'api-key': apiKey,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      sender: { name: 'UbiEncomendas', email: sender },
      to: [{ email: to }],
      subject,
      htmlContent: html
    }),
    signal: AbortSignal.timeout(10000)
  });

  if (!resposta.ok) {
    throw new Error(`Brevo recusou o envio (HTTP ${resposta.status}).`);
  }
}


// ===============================
// ROTAS - PÁGINA INICIAL
// ===============================

app.get('/', (req, res) => {
  res.redirect('/login.html');
});


// ===============================
// ROTAS - REGISTO E CONFIRMAÇÃO
// ===============================

app.post('/api/registar', registoLimiter, async (req, res) => {
  const { nome, numero_aluno, email, password } = req.body;

  if (!nome || !numero_aluno || !email || !password) {
    return res.status(400).json({
      erro: 'Nome, número de aluno, email e password são obrigatórios.'
    });
  }

  try {
    const passwordHash = await bcrypt.hash(password, 10);
    const tokenConfirmacao = crypto.randomBytes(32).toString('hex');

    db.run(
      `INSERT INTO utilizadores
       (nome, numero_aluno, email, password, tipo, confirmado, token_confirmacao)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [nome, numero_aluno, email, passwordHash, 'aluno', 0, tokenConfirmacao],
      async function (err) {
        if (err?.code === 'SQLITE_CONSTRAINT' &&
            err.message.includes('idx_utilizadores_email_unico')) {
          return res.status(409).json({ erro: 'Este email j\u00e1 est\u00e1 registado.' });
        }

        if (err) {
          return res.status(400).json({
            erro: 'Já existe uma conta com esse número de aluno ou email.'
          });
        }

        const baseUrl = process.env.BASE_URL || `http://localhost:${port}`;
        const linkConfirmacao = `${baseUrl}/confirmar/${tokenConfirmacao}`;

        try {
          await enviarEmail({
            to: email,
            subject: 'Confirmação da conta UbiEncomendas',
            html: `
              <h2>Bem-vindo ao UbiEncomendas</h2>
              <p>Olá ${nome},</p>
              <p>A tua conta foi criada com sucesso.</p>
              <p>Para ativares a conta, clica no link abaixo:</p>
              <p><a href="${linkConfirmacao}">Confirmar conta</a></p>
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
  } catch (error) {
    res.status(500).json({
      erro: 'Erro ao criar conta.'
    });
  }
});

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
// ROTAS - RECUPERAÇÃO DE PASSWORD
// ===============================

app.post('/api/recuperar-password', recuperarPasswordLimiter, (req, res) => {
  const { email } = req.body;

  if (!email) {
    return res.status(400).json({
      erro: 'O email é obrigatório.'
    });
  }

  db.get(
    'SELECT * FROM utilizadores WHERE email = ?',
    [email],
    async (err, utilizador) => {
      if (err) {
        return res.status(500).json({
          erro: 'Erro ao procurar utilizador.'
        });
      }

      if (!utilizador) {
        return res.json({
          mensagem: 'Se existir uma conta com esse email, será enviado um link de recuperação.'
        });
      }

      const tokenRecuperacao = crypto.randomBytes(32).toString('hex');
      const expira = Date.now() + 60 * 60 * 1000;

      db.run(
        `UPDATE utilizadores
         SET token_recuperacao = ?, token_recuperacao_expira = ?
         WHERE id = ?`,
        [tokenRecuperacao, expira, utilizador.id],
        async (erroUpdate) => {
          if (erroUpdate) {
            return res.status(500).json({
              erro: 'Erro ao gerar recuperação de password.'
            });
          }

          const baseUrl = process.env.BASE_URL || `http://localhost:${port}`;
          const link = `${baseUrl}/nova-password.html?token=${tokenRecuperacao}`;

          try {
            await enviarEmail({
              to: email,
              subject: 'Recuperação de password - UbiEncomendas',
              html: `
                <h2>Recuperação de password</h2>
                <p>Olá ${utilizador.nome},</p>
                <p>Foi pedido um link para alterar a tua password.</p>
                <p>Este link é válido durante 1 hora:</p>
                <p><a href="${link}">Definir nova password</a></p>
                <p>Se não foste tu a pedir isto, ignora este email.</p>
              `
            });

            res.json({
              mensagem: 'Se existir uma conta com esse email, será enviado um link de recuperação.'
            });
          } catch (error) {
            console.error('Erro ao enviar email de recuperação:', error.message);

            res.status(500).json({
              erro: 'Não foi possível enviar o email de recuperação.'
            });
          }
        }
      );
    }
  );
});

app.post('/api/nova-password', async (req, res) => {
  const { token, password } = req.body;

  if (!token || !password) {
    return res.status(400).json({
      erro: 'Token e nova password são obrigatórios.'
    });
  }

  db.get(
    `SELECT * FROM utilizadores
     WHERE token_recuperacao = ?
     AND token_recuperacao_expira > ?`,
    [token, Date.now()],
    async (err, utilizador) => {
      if (err) {
        return res.status(500).json({
          erro: 'Erro ao validar token.'
        });
      }

      if (!utilizador) {
        return res.status(400).json({
          erro: 'Token inválido ou expirado.'
        });
      }

      try {
        const passwordHash = await bcrypt.hash(password, 10);

        db.run(
          `UPDATE utilizadores
           SET password = ?, token_recuperacao = NULL, token_recuperacao_expira = NULL
           WHERE id = ?`,
          [passwordHash, utilizador.id],
          (erroUpdate) => {
            if (erroUpdate) {
              return res.status(500).json({
                erro: 'Erro ao atualizar password.'
              });
            }

            res.json({
              mensagem: 'Password alterada com sucesso. Já podes iniciar sessão.'
            });
          }
        );
      } catch (error) {
        res.status(500).json({
          erro: 'Erro ao encriptar nova password.'
        });
      }
    }
  );
});


// ===============================
// ROTAS - ENCOMENDAS
// ===============================

app.get('/api/encomendas', (req, res) => {
  db.all('SELECT * FROM encomendas ORDER BY id DESC', [], (err, rows) => {
    if (err) return res.status(500).json({ erro: err.message });
    res.json(rows);
  });
});

app.get('/api/encomendas/aluno/:nome', (req, res) => {
  const { nome } = req.params;

  db.all(
    'SELECT * FROM encomendas WHERE aluno = ? ORDER BY id DESC',
    [nome],
    (err, rows) => {
      if (err) return res.status(500).json({ erro: err.message });
      res.json(rows);
    }
  );
});

app.post('/api/encomendas', async (req, res) => {
  const { descricao, aluno, numero_aluno, tipo_entrega } = req.body;

  if (!descricao || !aluno || !numero_aluno || !tipo_entrega) {
    return res.status(400).json({
      erro: 'Descrição, aluno, número do aluno e tipo de entrega são obrigatórios.'
    });
  }

  db.get(
    `SELECT * FROM utilizadores
     WHERE nome = ? AND numero_aluno = ? AND tipo = ? AND confirmado = 1`,
    [aluno, numero_aluno, 'aluno'],
    async (err, utilizador) => {
      if (err) return res.status(500).json({ erro: err.message });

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
            if (err) return res.status(500).json({ erro: err.message });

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

app.put('/api/encomendas/:id', (req, res) => {
  const { id } = req.params;
  const { estado } = req.body;

  if (!estado) {
    return res.status(400).json({ erro: 'O estado é obrigatório.' });
  }

  const dataAtual = agora();

  db.get('SELECT * FROM encomendas WHERE id = ?', [id], (erroBusca, encomenda) => {
    if (erroBusca) return res.status(500).json({ erro: erroBusca.message });
    if (!encomenda) return res.status(404).json({ erro: 'Encomenda não encontrada.' });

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
      if (err) return res.status(500).json({ erro: err.message });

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

app.delete('/api/encomendas/:id', (req, res) => {
  const { id } = req.params;

  db.run('DELETE FROM encomendas WHERE id = ?', [id], function (err) {
    if (err) return res.status(500).json({ erro: err.message });
    res.json({ mensagem: 'Encomenda apagada com sucesso.' });
  });
});


// ===============================
// ROTAS - QR CODE
// ===============================

app.post('/api/validar', (req, res) => {
  const { codigo } = req.body;

  if (!codigo) {
    return res.status(400).json({ erro: 'Código é obrigatório.' });
  }

  db.get(
    'SELECT * FROM encomendas WHERE codigo_qr = ?',
    [codigo],
    (err, encomenda) => {
      if (err) return res.status(500).json({ erro: err.message });
      if (!encomenda) return res.status(404).json({ erro: 'Encomenda não encontrada.' });

      if (encomenda.estado === 'Levantada' || encomenda.estado === 'Entregue') {
        return res.status(400).json({ erro: 'Esta encomenda já foi validada.' });
      }

      const dataAtual = agora();

      db.run(
        'UPDATE encomendas SET estado = ?, data_atualizacao = ?, data_levantamento = ? WHERE id = ?',
        ['Levantada', dataAtual, dataAtual, encomenda.id],
        function (erro2) {
          if (erro2) return res.status(500).json({ erro: erro2.message });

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

app.get('/api/notificacoes/:aluno', (req, res) => {
  const { aluno } = req.params;

  db.all(
    'SELECT * FROM notificacoes WHERE aluno = ? ORDER BY id DESC',
    [aluno],
    (err, rows) => {
      if (err) return res.status(500).json({ erro: err.message });
      res.json(rows);
    }
  );
});


// ===============================
// ROTAS - AUTENTICAÇÃO
// ===============================

app.post('/api/login', loginLimiter, (req, res) => {
  const { nome, password } = req.body;

  if (!nome || !password) {
    return res.status(400).json({
      erro: 'Nome/email e password são obrigatórios.'
    });
  }

  db.get(
    'SELECT * FROM utilizadores WHERE nome = ? OR email = ?',
    [nome, nome],
    async (err, utilizador) => {
      if (err) return res.status(500).json({ erro: err.message });

      if (!utilizador) {
        return res.status(401).json({ erro: 'Credenciais inválidas.' });
      }

      const passwordValida = await bcrypt.compare(password, utilizador.password);

      if (!passwordValida) {
        return res.status(401).json({ erro: 'Credenciais inválidas.' });
      }

      if (utilizador.tipo === 'aluno' && utilizador.confirmado !== 1) {
        return res.status(403).json({
          erro: 'Conta ainda não confirmada. Verifica o teu email.'
        });
      }

      const token = gerarToken(utilizador);

      res.json({
        mensagem: 'Login com sucesso.',
        token,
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

app.get('/api/utilizadores', autenticarToken, apenasAdmin, (req, res) => {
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