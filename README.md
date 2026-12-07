# College AI Assistant

A role-protected college information assistant. Admins upload policy and academic PDFs; students ask questions answered only from retrieved passages, with document and page citations.

## Architecture

```text
Browser (React + TypeScript + Vite)
  ├─ Student chat, sources, and conversation history
  └─ Admin dashboard, category management, PDF upload
              │ Axios + JWT
              ▼
FastAPI REST API
  ├─ Authentication and role authorization
  ├─ PDF extraction → page-aware chunks → Sentence Transformers embeddings
  ├─ Similarity retrieval → grounded Groq response → citations
  └─ SQLAlchemy models and Alembic migrations
              │
              ▼
PostgreSQL + pgvector ── uploaded PDF volume
```

### Folder structure

```text
.
├── backend/
│   ├── app/{api,core,database,models,rag,schemas,services,utils}/
│   ├── alembic/versions/
│   ├── tests/
│   └── requirements.txt  alembic.ini
├── frontend/
│   ├── src/{components,context,layouts,pages,services,types}/
│   └── package.json  vite.config.ts
├── .env.example
└── README.md
```

## Local development

Use Python 3.10+ and Node 20+. Set `DATABASE_URL` to a PostgreSQL database with pgvector installed, or use SQLite for development and API tests (vector ranking then runs in application memory). Copy `.env.example` to `.env` and set a unique `SECRET_KEY` of at least 32 characters, a Groq API key, `ADMIN_EMAIL`, and a unique `ADMIN_PASSWORD` of at least 12 characters.

```bash
cp .env.example .env
# For SQLite development, set DATABASE_URL=sqlite:///./college_assistant.db in .env.
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
alembic upgrade head
uvicorn app.main:app --reload
```

In another terminal:

```bash
cd frontend
npm install
npm run dev
```

API docs: http://localhost:8000/docs. Environment configuration is documented in `.env.example`. The first Sentence Transformers model use downloads the configured model; Groq credentials are never sent to the browser. Admin login uses the bootstrap credentials from `.env`; students can register through the app.

## Safety and behavior

- Public registration always creates a student; admin access is provisioned only through the bootstrap environment credentials.
- PDF type, size, empty/scanned text, and content duplicates are checked. Document vectors and rows are removed together on delete.
- The answer prompt requires citations and abstention when sources do not support a response. Similarity threshold and result limit are configurable.
- Groq must be configured for question answering. Provider failures are returned as errors rather than fabricated answers.
- For production, terminate TLS at a trusted proxy, set strong secrets, back up PostgreSQL and uploaded files, and tune upload/rate limits to deployment needs.
# College-AI-assistant
