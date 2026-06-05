const express = require("express");
const app = express();

app.use(express.json());

// ── Banco de dados em memória ──────────────────────────────────────────────────
const db = {
  salas: [
    { id: 1, nome: "Sala 101", capacidade: 30, andar: 1, descricao: "Sala de matemática" },
    { id: 2, nome: "Sala 202", capacidade: 25, andar: 2, descricao: "Sala de português" },
  ],
  alunos: [
    { id: 1, nome: "Ana Silva",   email: "ana@escola.com",   matricula: "2024001", salaId: 1 },
    { id: 2, nome: "Bruno Costa", email: "bruno@escola.com", matricula: "2024002", salaId: 1 },
    { id: 3, nome: "Carla Dias",  email: "carla@escola.com", matricula: "2024003", salaId: 2 },
  ],
  nextId: { salas: 3, alunos: 4 },
};

// ── Rotas: Salas ───────────────────────────────────────────────────────────────

// GET /salas
app.get("/salas", (req, res) => {
  res.json(db.salas);
});

// GET /salas/:id
app.get("/salas/:id", (req, res) => {
  const sala = db.salas.find((s) => s.id === Number(req.params.id));
  if (!sala) return res.status(404).json({ erro: "Sala não encontrada" });
  res.json(sala);
});

// GET /salas/:id/alunos
app.get("/salas/:id/alunos", (req, res) => {
  const id = Number(req.params.id);
  const sala = db.salas.find((s) => s.id === id);
  if (!sala) return res.status(404).json({ erro: "Sala não encontrada" });

  const alunos = db.alunos.filter((a) => a.salaId === id);
  res.json({ sala, alunos, total: alunos.length });
});

// POST /salas
app.post("/salas", (req, res) => {
  const { nome, capacidade, andar, descricao } = req.body;

  if (!nome || !capacidade || !andar)
    return res.status(400).json({ erro: "nome, capacidade e andar são obrigatórios" });
  if (capacidade <= 0)
    return res.status(400).json({ erro: "capacidade deve ser maior que zero" });

  const nova = { id: db.nextId.salas++, nome, capacidade: Number(capacidade), andar: Number(andar), descricao: descricao || "" };
  db.salas.push(nova);
  res.status(201).json(nova);
});

// PUT /salas/:id
app.put("/salas/:id", (req, res) => {
  const sala = db.salas.find((s) => s.id === Number(req.params.id));
  if (!sala) return res.status(404).json({ erro: "Sala não encontrada" });

  const { nome, capacidade, andar, descricao } = req.body;
  if (nome !== undefined) sala.nome = nome;
  if (capacidade !== undefined) sala.capacidade = Number(capacidade);
  if (andar !== undefined) sala.andar = Number(andar);
  if (descricao !== undefined) sala.descricao = descricao;

  res.json(sala);
});

// DELETE /salas/:id
app.delete("/salas/:id", (req, res) => {
  const id = Number(req.params.id);
  const index = db.salas.findIndex((s) => s.id === id);
  if (index === -1) return res.status(404).json({ erro: "Sala não encontrada" });

  const alunosNaSala = db.alunos.filter((a) => a.salaId === id);
  if (alunosNaSala.length > 0)
    return res.status(409).json({ erro: "Não é possível remover sala com alunos matriculados", alunos: alunosNaSala.length });

  const [removida] = db.salas.splice(index, 1);
  res.json({ mensagem: "Sala removida com sucesso", sala: removida });
});

// ── Rotas: Alunos ──────────────────────────────────────────────────────────────

// GET /alunos  (filtros opcionais: ?nome=&salaId=)
app.get("/alunos", (req, res) => {
  let resultado = db.alunos;

  if (req.query.salaId)
    resultado = resultado.filter((a) => a.salaId === Number(req.query.salaId));
  if (req.query.nome) {
    const busca = req.query.nome.toLowerCase();
    resultado = resultado.filter((a) => a.nome.toLowerCase().includes(busca));
  }

  res.json(resultado);
});

// GET /alunos/:id
app.get("/alunos/:id", (req, res) => {
  const aluno = db.alunos.find((a) => a.id === Number(req.params.id));
  if (!aluno) return res.status(404).json({ erro: "Aluno não encontrado" });

  const sala = db.salas.find((s) => s.id === aluno.salaId) || null;
  res.json({ ...aluno, sala });
});

// POST /alunos
app.post("/alunos", (req, res) => {
  const { nome, email, matricula, salaId } = req.body;

  if (!nome || !email || !matricula || !salaId)
    return res.status(400).json({ erro: "nome, email, matricula e salaId são obrigatórios" });

  const sala = db.salas.find((s) => s.id === Number(salaId));
  if (!sala) return res.status(404).json({ erro: "Sala não encontrada" });

  if (db.alunos.filter((a) => a.salaId === Number(salaId)).length >= sala.capacidade)
    return res.status(409).json({ erro: "Sala sem capacidade disponível" });

  if (db.alunos.some((a) => a.matricula === matricula))
    return res.status(409).json({ erro: "Matrícula já cadastrada" });

  if (db.alunos.some((a) => a.email === email))
    return res.status(409).json({ erro: "E-mail já cadastrado" });

  const novo = { id: db.nextId.alunos++, nome, email, matricula, salaId: Number(salaId) };
  db.alunos.push(novo);
  res.status(201).json(novo);
});

// PUT /alunos/:id
app.put("/alunos/:id", (req, res) => {
  const aluno = db.alunos.find((a) => a.id === Number(req.params.id));
  if (!aluno) return res.status(404).json({ erro: "Aluno não encontrado" });

  const { nome, email, matricula, salaId } = req.body;

  if (salaId !== undefined) {
    const sala = db.salas.find((s) => s.id === Number(salaId));
    if (!sala) return res.status(404).json({ erro: "Sala não encontrada" });

    const ocupacao = db.alunos.filter((a) => a.salaId === Number(salaId) && a.id !== aluno.id).length;
    if (ocupacao >= sala.capacidade)
      return res.status(409).json({ erro: "Sala sem capacidade disponível" });

    aluno.salaId = Number(salaId);
  }

  if (nome !== undefined) aluno.nome = nome;
  if (email !== undefined) aluno.email = email;
  if (matricula !== undefined) aluno.matricula = matricula;

  res.json(aluno);
});

// DELETE /alunos/:id
app.delete("/alunos/:id", (req, res) => {
  const index = db.alunos.findIndex((a) => a.id === Number(req.params.id));
  if (index === -1) return res.status(404).json({ erro: "Aluno não encontrado" });

  const [removido] = db.alunos.splice(index, 1);
  res.json({ mensagem: "Aluno removido com sucesso", aluno: removido });
});

// ── Rota raiz ──────────────────────────────────────────────────────────────────
app.get("/", (req, res) => {
  res.json({
    nome: "Escola API",
    endpoints: {
      "GET /salas": "Listar salas",
      "GET /salas/:id": "Buscar sala",
      "GET /salas/:id/alunos": "Alunos da sala",
      "POST /salas": "Criar sala",
      "PUT /salas/:id": "Atualizar sala",
      "DELETE /salas/:id": "Remover sala",
      "GET /alunos": "Listar alunos (?nome=&salaId=)",
      "GET /alunos/:id": "Buscar aluno",
      "POST /alunos": "Matricular aluno",
      "PUT /alunos/:id": "Atualizar aluno",
      "DELETE /alunos/:id": "Remover aluno",
    },
  });
});

app.use((req, res) => res.status(404).json({ erro: "Rota não encontrada" }));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Escola API rodando em http://localhost:${PORT}`));