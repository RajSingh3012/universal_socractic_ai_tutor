# Universal Socratic AI Tutor

An AI tutoring application that teaches through guided Socratic questions instead of giving answers away. Learners upload a document or paste a YouTube link, and the tutor builds a conversation around that material, tracking progress as they go.

## Features

- **Document ingestion** — upload PDFs; text is extracted and used as tutoring context
- **YouTube ingestion** — paste a video link; the transcript becomes lesson material
- **Socratic chat** — a local LLM (Ollama, `qwen2.5`) asks guiding questions and adapts to responses
- **Progress tracking** — learner progress stored in SQLite
- **Request queueing** — backend queue handling so chat requests are processed in order
- **Modern frontend** — React + Vite single-page app

## Architecture

```
frontend/   React + Vite UI (dev server on http://localhost:5173)
backend/
  api.py            FastAPI app: /upload, /youtube, chat endpoints, CORS for the frontend
  ai_brain.py       Ollama LLM calls and Socratic prompting logic
  ingestor/
    ingestor.py     PDF / YouTube transcript ingestion
  progress.db       SQLite progress database (created locally, not in repo)
  uploads/          Uploaded learner files (created locally, not in repo)
requirements.txt    Backend Python dependencies
```

## Tech stack

Python · FastAPI · Pydantic · Ollama (qwen2.5) · SQLite · pypdf · youtube-transcript-api · React · Vite

## How to run

Prerequisites: Python 3.10+, Node.js, and [Ollama](https://ollama.com) running locally with the model pulled:

```bash
ollama pull qwen2.5
```

Backend:

```bash
pip install -r requirements.txt
cd backend
uvicorn api:app --reload --port 8000
```

Frontend (in a second terminal):

```bash
cd frontend
npm install
npm run dev
```

Then open http://localhost:5173, upload a PDF or paste a YouTube link, and start learning.

## What I built

- FastAPI backend with upload, YouTube, and chat endpoints plus CORS configuration
- Ingestion pipeline for PDFs and YouTube transcripts
- Socratic prompting and LLM integration via a locally hosted model (no API keys required)
- SQLite-backed progress tracking
- React frontend for chat, uploads, and progress display

## Author

Raj Singh — M.S. in Analytics, Saint Louis University · [GitHub](https://github.com/RajSingh3012) · [LinkedIn](https://linkedin.com/in/rajsingh3020)
