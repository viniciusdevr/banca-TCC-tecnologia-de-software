# BancaTCC

Sistema de agendamento de banca de TCC e postagem do PDF.

**Tecnologias:** React (Vite) · TypeScript (`strict`) · Bootstrap 5 · React Router · JSON Server

## Integrantes

- Vinícius Rodrigues Gonçalves Ferreira — matrícula 20241002802820

## Como executar

```bash
npm install
npm run api   # terminal 1 — JSON Server em http://localhost:3001 (ou npm run api:exemplo)
npm run dev   # terminal 2 — aplicação em http://localhost:5173
```

Para conferir a compilação: `npm run build`.

## Bancos de dados

- **`db.json`** (usado por `npm run api`): começa vazio, só com a coordenadora. Serve para cadastrar tudo do zero.
- **`db.exemplo.json`** (usado por `npm run api:exemplo`): já vem com dados de teste para demonstrar todas as telas.

### Começando do zero (`npm run api`)

Entre como **helena@univ.edu.br** (senha **123**) e cadastre nesta ordem:

1. Período letivo
2. Salas
3. Cursos
4. Professores e alunos (todos entram com a senha inicial **123**)

> Alunos e professores também podem se cadastrar sozinhos pelo link **"Cadastre-se"** na tela de login,
> escolhendo a própria senha (o aluno precisa que já exista pelo menos um curso cadastrado).

Depois, o aluno cadastra o TCC e envia o PDF, o professor aprova e o aluno solicita a banca.

## Usuários de teste do `db.exemplo.json`

Todos com a senha **123**.

| Perfil      | E-mail                 | Situação no db.exemplo.json                          |
|-------------|------------------------|------------------------------------------------------|
| Aluno       | mariana@univ.edu.br    | TCC APTO_BANCA (pode solicitar banca)                |
| Aluno       | joao@univ.edu.br       | TCC AGENDADO, banca CONFIRMADA (aguardando notas)    |
| Aluno       | beatriz@univ.edu.br    | TCC APROVADO, banca REALIZADA (com nota final)       |
| Aluno       | lucas@univ.edu.br      | TCC EM_ANDAMENTO, PDF v1 PENDENTE                    |
| Professor   | carlos@univ.edu.br     | Orientador da Mariana, Beatriz e Lucas               |
| Professor   | marta@univ.edu.br      | Orientadora do João                                  |
| Professor   | ana.reis@univ.edu.br   | Coorientadora da Mariana                             |
| Professor   | rui@ufg.br             | Membro externo (UFG)                                 |
| Professor   | paulo@univ.edu.br      | Avaliador na banca do João                           |
| Coordenador | helena@univ.edu.br     | Coordenadora do curso                                |

### Roteiro rápido de demonstração

1. **Lucas** envia um PDF → **Carlos** aprova em "PDFs dos orientandos" → TCC do Lucas fica APTO_BANCA.
2. **Mariana** solicita a banca escolhendo avaliadores, data/hora e sala (o sistema não deixa usar uma sala já ocupada).
3. Os avaliadores aceitam o convite em "Minhas bancas" e **Helena** confirma a banca na "Agenda de bancas".
4. Na banca do **João** (já confirmada), **Marta**, **Carlos** e **Paulo** registram as notas → o sistema calcula a nota final e o resultado.

## Estrutura

```
src/
├── components/  componentes visuais reutilizáveis (não acessam a API)
├── models/      interfaces do MER, tipos de união e regras puras (ex.: calcularNotaFinal)
├── pages/       telas (uma por rota), chamam os services
├── routes/      AppRoutes.tsx: todas as rotas do sistema (por perfil)
├── services/    funções tipadas de acesso ao JSON Server (api.ts + um service por coleção)
├── App.tsx      componente principal, só chama o AppRoutes
└── main.tsx
```

## Requisitos implementados

| ID   | Requisito                     | Onde                                                     | Status |
|------|-------------------------------|----------------------------------------------------------|--------|
| RF01 | Login                         | `pages/Login.tsx`, `services/authService.ts`             | ✅ |
| RF02 | Manter salas                  | `pages/Salas.tsx`                                        | ✅ |
| RF03 | Manter períodos letivos       | `pages/Periodos.tsx`                                     | ✅ |
| RF04 | Manter professores            | `pages/Professores.tsx`                                  | ✅ |
| —    | Cadastro de cursos e alunos   | `pages/Cursos.tsx`, `pages/Alunos.tsx`                   | ✅ |
| RF05 | Cadastrar TCC                 | `pages/CadastroTcc.tsx`                                  | ✅ |
| RF06 | Enviar PDF                    | `pages/EnvioPdf.tsx`                                     | ✅ |
| RF07 | Validar arquivo (PDF ≤ 20 MB) | `models/ArquivoTcc.ts` → `validarArquivoPdf`             | ✅ |
| RF08 | Histórico de versões          | `pages/EnvioPdf.tsx`, `pages/ArquivosOrientandos.tsx`    | ✅ |
| RF09 | Aprovar ou rejeitar PDF       | `pages/ArquivosOrientandos.tsx`                          | ✅ |
| RF10 | Solicitar banca               | `pages/SolicitarBanca.tsx`                               | ✅ |
| RF11 | Verificar conflito de sala    | `models/Banca.ts` → `buscarConflitoDeSala`               | ✅ |
| RF12 | Agenda de bancas              | `pages/AgendaBancas.tsx`                                 | ✅ |
| RF13 | Registrar avaliação           | `pages/AvaliacaoBanca.tsx`                               | ✅ |
| RF14 | Calcular resultado            | `models/Avaliacao.ts` → `calcularNotaFinal`, `calcularResultado` | ✅ |

## Observações e simplificações

- O login é simulado (busca em `/usuarios` por e-mail e senha, sem criptografia).
- O JSON Server não guarda arquivos: em `arquivos` ficam só os metadados do PDF
  (nome, tamanho, tipo, versão, data e o hash SHA-256 calculado no navegador).
- Em `avaliacoes` foi incluído o campo `exigeCorrecoes` (boolean), necessário para o RF14
  ("algum membro exigir correções").
- As chaves estrangeiras seguem o padrão `tccId`, `salaId`, `bancaId`… para funcionar com `_expand` e `_embed`.
  Como o JSON Server pluraliza em inglês (`professor` → `professors`), os professores são buscados à parte
  em vez de usar `_expand=professor`.
- O JSON Server 0.17 apaga em cascata os registros ligados; por isso o sistema não deixa excluir salas,
  períodos, professores, cursos ou alunos que já estão em uso.
- O script `api` roda `json-server db.json --port 3001` **sem** `--watch`: no Windows o `--watch` detecta as
  próprias gravações do JSON Server e reinicia o servidor no meio das requisições (erro "connection refused").
  Sem ele, os dados continuam sendo salvos no `db.json` normalmente.
- Regra de status: solicitar a banca deixa o TCC como AGENDADO; cancelar a banca volta para APTO_BANCA;
  quando todos os titulares avaliam, a banca fica REALIZADA e o TCC recebe o resultado.
