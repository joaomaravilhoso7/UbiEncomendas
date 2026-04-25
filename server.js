const express = require('express');
const db = require('./database/db');
const QRCode = require('qrcode');

const app = express();
const port = process.env.PORT || 3000;
app.listen(port, () => {
  console.log("Server running on port " + port);
});
/* =========================
   MIDDLEWARES
========================= */

// Servir ficheiros estáticos (HTML, CSS, JS)
app.use(express.static('public'));

// Permitir receber JSON no body
app.use(express.json());

/* =========================
   FUNÇÕES AUXILIARES
========================= */

// Função para obter data/hora atual (formato PT)
function agora() {
  return new Date().toLocaleString('pt-PT');
}

/* =========================
   ENCOMENDAS
========================= */

// 🔹 Listar todas as encomendas
app.get('/api/encomendas', (req, res) => {
  db.all('SELECT * FROM encomendas ORDER BY id DESC', [], (err, rows) => {
    if (err) return res.status(500).json({ erro: err.message });
    res.json(rows);
  });
});

// 🔹 Listar encomendas de um aluno específico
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

// 🔹 Criar nova encomenda
app.post('/api/encomendas', async (req, res) => {
  const { descricao, aluno, tipo_entrega } = req.body;

  // Validação dos dados
  if (!descricao || !aluno || !tipo_entrega) {
    return res.status(400).json({
      erro: 'Descrição, aluno e tipo de entrega são obrigatórios.'
    });
  }

  try {
    // Gerar código único e QR Code
    const codigo = `${descricao}-${aluno}-${Date.now()}`;
    const qr = await QRCode.toDataURL(codigo);
    const dataAtual = agora();

    // Inserir na base de dados
    db.run(
      `INSERT INTO encomendas
      (descricao, aluno, estado, qr, codigo_qr, data_criacao, data_atualizacao, data_rececao, tipo_entrega)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [descricao, aluno, 'Registada', qr, codigo, dataAtual, dataAtual, dataAtual, tipo_entrega],
      function (err) {
        if (err) {
          console.error('ERRO AO INSERIR ENCOMENDA:', err.message);
          return res.status(500).json({ erro: err.message });
        }

        // Resposta ao cliente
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

// 🔹 Atualizar estado de uma encomenda
app.put('/api/encomendas/:id', (req, res) => {
  const { id } = req.params;
  const { estado } = req.body;

  // Validação
  if (!estado) {
    return res.status(400).json({ erro: 'O estado é obrigatório.' });
  }

  const dataAtual = agora();

  // Verificar se a encomenda existe
  db.get('SELECT * FROM encomendas WHERE id = ?', [id], (erroBusca, encomenda) => {
    if (erroBusca) return res.status(500).json({ erro: erroBusca.message });
    if (!encomenda) return res.status(404).json({ erro: 'Encomenda não encontrada.' });

    let query = 'UPDATE encomendas SET estado = ?, data_atualizacao = ?';
    const params = [estado, dataAtual];

    // Atualizar datas conforme o estado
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

    // Executar update
    db.run(query, params, function (err) {
      if (err) return res.status(500).json({ erro: err.message });

      // Criar notificação
      if (estado === 'Disponível para levantamento') {
        db.run(
          'INSERT INTO notificacoes (aluno, mensagem) VALUES (?, ?)',
          [encomenda.aluno, 'A tua encomenda está disponível para levantamento.']
        );
      }

      res.json({ mensagem: 'Estado atualizado com sucesso.' });
    });
  });
});

// 🔹 Apagar encomenda
app.delete('/api/encomendas/:id', (req, res) => {
  const { id } = req.params;

  db.run('DELETE FROM encomendas WHERE id = ?', [id], function (err) {
    if (err) return res.status(500).json({ erro: err.message });
    res.json({ mensagem: 'Encomenda apagada com sucesso.' });
  });
});

/* =========================
   VALIDAÇÃO QR
========================= */

// 🔹 Validar QR Code (levantamento)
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

      // Verificar se já foi levantada
      if (encomenda.estado === 'Levantada' || encomenda.estado === 'Entregue') {
        return res.status(400).json({ erro: 'Esta encomenda já foi validada.' });
      }

      const dataAtual = agora();

      // Atualizar estado para levantada
      db.run(
        'UPDATE encomendas SET estado = ?, data_atualizacao = ?, data_levantamento = ? WHERE id = ?',
        ['Levantada', dataAtual, dataAtual, encomenda.id],
        function (erro2) {
          if (erro2) return res.status(500).json({ erro: erro2.message });

          // Criar notificação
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

/* =========================
   NOTIFICAÇÕES
========================= */

// 🔹 Obter notificações de um aluno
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

/* =========================
   LOGIN
========================= */

// 🔹 Login de utilizador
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

/* =========================
   SERVIDOR
========================= */

// 🔹 Iniciar servidor
app.listen(port, () => {
  console.log(`Servidor a correr na porta ${port}`);
});
});