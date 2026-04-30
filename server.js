// ===============================
// IMPORTAÇÃO DE MÓDULOS
// ===============================
const express = require('express');
const db = require('./database/db');
const QRCode = require('qrcode');

const app = express();
const port = process.env.PORT || 3000;


// ===============================
// MIDDLEWARE
// ===============================

// Servir ficheiros estáticos da pasta public
app.use(express.static('public'));

// Permitir receber dados em formato JSON
app.use(express.json());


// ===============================
// FUNÇÕES AUXILIARES
// ===============================

// Devolve a data e hora atual no formato português
function agora() {
  return new Date().toLocaleString('pt-PT');
}


// ===============================
// ROTAS - ENCOMENDAS
// ===============================

// Listar todas as encomendas
app.get('/api/encomendas', (req, res) => {
  db.all('SELECT * FROM encomendas ORDER BY id DESC', [], (err, rows) => {
    if (err) return res.status(500).json({ erro: err.message });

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
      if (err) return res.status(500).json({ erro: err.message });

      res.json(rows);
    }
  );
});


// Criar uma nova encomenda com QR Code
app.post('/api/encomendas', async (req, res) => {
  const { descricao, aluno, tipo_entrega } = req.body;

  if (!descricao || !aluno || !tipo_entrega) {
    return res.status(400).json({
      erro: 'Descrição, aluno e tipo de entrega são obrigatórios.'
    });
  }

  try {
    const codigo = `${descricao}-${aluno}-${Date.now()}`;
    const qr = await QRCode.toDataURL(codigo);
    const dataAtual = agora();

    db.run(
      `INSERT INTO encomendas
      (descricao, aluno, estado, qr, codigo_qr, data_criacao, data_atualizacao, data_rececao, tipo_entrega)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        descricao,
        aluno,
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
});


// Atualizar o estado de uma encomenda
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

     // Criar notificações conforme o novo estado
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
    if (err) return res.status(500).json({ erro: err.message });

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

          // Criar notificação após validação da encomenda
          db.run(
            'INSERT INTO notificacoes (aluno, mensagem) VALUES (?, ?)',
            [encomenda.aluno, 'A tua encomenda foi levantada com sucesso.']
          );

          res.json({
            mensagem: 'Encomenda validada com sucesso.',
            encomenda: {
              descricao: encomenda.descricao,
              aluno: encomenda.aluno,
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
      if (err) return res.status(500).json({ erro: err.message });

      res.json(rows);
    }
  );
});


// ===============================
// ROTAS - AUTENTICAÇÃO
// ===============================

// Login de utilizador
app.post('/api/login', (req, res) => {
  const { nome, password } = req.body;

  if (!nome || !password) {
    return res.status(400).json({ erro: 'Nome e password são obrigatórios.' });
  }

  db.get(
    'SELECT * FROM utilizadores WHERE nome = ? AND password = ?',
    [nome, password],
    (err, utilizador) => {
      if (err) return res.status(500).json({ erro: err.message });
      if (!utilizador) return res.status(401).json({ erro: 'Credenciais inválidas.' });

      res.json({
        mensagem: 'Login com sucesso.',
        utilizador: {
          id: utilizador.id,
          nome: utilizador.nome,
          tipo: utilizador.tipo
        }
      });
    }
  );
});


// ===============================
// INICIALIZAÇÃO DO SERVIDOR
// ===============================

app.listen(port, () => {
  console.log(`Servidor a correr na porta ${port}`);
});