<div align="center">

# BLACK BULL AI

**A full-stack, context-aware AI chat assistant with customizable personal memory, JWT authentication, and persistent conversation history.**

[![Live Demo](https://img.shields.io/badge/Live_Demo-Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://black-bull-ai001.vercel.app/)
[![Backend API](https://img.shields.io/badge/Backend_API-Render-46E3B7?style=for-the-badge&logo=render&logoColor=black)](https://blackbull-ai.onrender.com/docs)
[![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![Next.js](https://img.shields.io/badge/Next.js-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![Python](https://img.shields.io/badge/Python_3.12+-3776AB?style=for-the-badge&logo=python&logoColor=white)](https://www.python.org/)
[![Gemini API](https://img.shields.io/badge/Google_Gemini_API-8E75B2?style=for-the-badge&logo=googlegemini&logoColor=white)](https://ai.google.dev/)

</div>

---

## Live Links & Resources

- **Web Application (Frontend):** [https://black-bull-ai001.vercel.app/](https://black-bull-ai001.vercel.app/)
- **Interactive API Docs (Swagger UI):** [https://blackbull-ai.onrender.com/docs](https://blackbull-ai.onrender.com/docs)
- **Source Code:** [github.com/Mdyasin2005/BlackBull-Ai](https://github.com/Mdyasin2005/BlackBull-Ai)

> **Cold-Start Notice:** The backend API is hosted on Render's free tier, which spins down after 15 minutes of inactivity. The first login or chat request after an idle period may take **30–50 seconds** while the container wakes up; subsequent requests respond in real time.

---

## Table of Contents

- [Overview](#overview)
- [Core Features](#core-features)
- [System Architecture](#system-architecture)
  - [High-Level Flow](#high-level-flow)
  - [Core Layers & Data Flow](#core-layers--data-flow)
  - [Request Lifecycle (Chat Turn)](#request-lifecycle-chat-turn)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Local Development Setup](#local-development-setup)
- [Environment Variables](#environment-variables)
- [API Endpoints Reference](#api-endpoints-reference)
- [Cloud Deployment Guide](#cloud-deployment-guide)
- [Troubleshooting](#troubleshooting)
- [Author](#author)

---

## Overview

**BLACK BULL AI** is an end-to-end full-stack AI assistant built from scratch without third-party BaaS dependencies. Instead of relying on external authentication or vector database providers, it implements self-contained **JWT authentication**, **SQLite persistence**, and a **customizable personal memory manager** directly inside a **FastAPI** backend paired with a responsive **Next.js** frontend.

---

## Core Features

### 1. Custom Personal Memory Manager
- **User-Controlled Context:** Add, view, edit, and delete personal memories directly from the dedicated Memory section in the interface.
- **Persistent Personalization:** Stored per user in SQLite and injected into AI prompts so BLACK BULL AI remembers your name, role, preferences, and ongoing projects across separate chat sessions without requiring you to repeat yourself.

### 2. Secure User Accounts & Authentication
- **Registration & Login:** Full sign-up and sign-in workflow with salted password hashing (`passlib[bcrypt]`).
- **Stateless Session Security:** Issues signed JSON Web Tokens (`python-jose`) for authenticated API calls and route protection.

### 3. Persistent Chat History
- **Multi-Session Conversations:** Every conversation thread and message is saved to your user profile.
- **Instant Context Restoration:** Reopen previous conversations from the sidebar at any time and continue right where you left off.

### 4. Real-Time Gemini AI Integration
- **Contextual Generation:** Connects to the **Google Gemini API** (`google-genai`) via FastAPI to generate fast, structured, and context-aware responses enriched by your active conversation history and saved memories.

---

## System Architecture

**BLACK BULL AI** uses a decoupled client-server architecture where a **Next.js** web client communicates over HTTPS with a **FastAPI** backend, assembling user memories and chat history before calling the **Google Gemini API**.

### High-Level Flow

```mermaid
flowchart LR
    subgraph Client["Client Layer · Vercel"]
        UI["Next.js App Router UI"]
        AuthState["JWT Token & Session State"]
    end

    subgraph API["Application Layer · Render"]
        FastAPI["FastAPI REST API"]
        AuthSvc["Auth & Memory Service"]
        PromptBuilder["Context & Prompt Builder"]
    end

    subgraph Storage["Persistence Layer"]
        SQLite[("SQLite Database\nUsers · Memories · Chats")]
    end

    subgraph LLM["External AI Layer"]
        Gemini["Google Gemini API\ngoogle-genai"]
    end

    UI <-->|"JSON + Bearer JWT"| FastAPI
    AuthState -.->|"Attaches Token"| UI
    FastAPI --> AuthSvc
    AuthSvc <--> SQLite
    AuthSvc --> PromptBuilder
    PromptBuilder <-->|"History & Memories"| SQLite
    PromptBuilder -->|"Enriched Prompt"| Gemini
    Gemini -->|"Generated Response"| FastAPI
```

### Core Layers & Data Flow

| Layer | Component / Service | Responsibility | Key Data Handled |
| :--- | :--- | :--- | :--- |
| **Frontend** | **Next.js** (Vercel) | Renders chat threads, memory controls, and auth views; sends Bearer tokens on protected requests. | JWT access token, UI state, chat & memory views |
| **Backend API** | **FastAPI** (Render) | Validates requests, enforces JWT auth, manages CRUD operations, and orchestrates prompt assembly. | `Authorization: Bearer <token>`, JSON payloads |
| **Database** | **SQLite** | Stores relational user data locally without external database or BaaS dependencies. | Users & hashed passwords, personal memories, sessions & messages |
| **AI Engine** | **Google Gemini API** | Generates context-aware completions using system instructions, saved memories, and recent turns. | System context, user memories, conversation history |

### Request Lifecycle (Chat Turn)

1. **Authenticate:** The client sends a chat prompt with a signed JWT (`python-jose`) to FastAPI.
2. **Load Context:** FastAPI verifies the user, fetches saved personal memories and recent thread messages from **SQLite**, and merges them into the prompt context.
3. **Generate Reply:** FastAPI calls the **Google Gemini API** (`google-genai`) with the assembled context.
4. **Persist & Return:** Both the user prompt and AI reply are saved to **SQLite** and returned as JSON to the **Next.js** frontend.

---

## Tech Stack

| Category | Technologies |
| :--- | :--- |
| **Frontend** | Next.js, React, TypeScript / JavaScript, Tailwind CSS |
| **Backend** | Python 3.12+, FastAPI, Uvicorn, `passlib[bcrypt]`, `python-jose` |
| **Database** | SQLite |
| **AI & Cloud** | Google Gemini API (`google-genai`), Vercel (Frontend), Render (Backend) |

---

## Project Structure

```text
BlackBull-Ai/
├── frontend/          # Next.js web application (UI, auth state, chat & memory views)
├── backend/           # FastAPI app, JWT auth, memory & chat routes, SQLite models
└── README.md          # Project documentation
```

---

## Local Development Setup

### 1. Clone the Repository
```bash
git clone https://github.com/Mdyasin2005/BlackBull-Ai.git
cd BlackBull-Ai
```

### 2. Start the Backend (FastAPI)
```bash
cd backend
python -m venv .venv
source .venv/bin/activate   # On Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload
```
The API will be available at `http://localhost:8000` (Swagger UI at `http://localhost:8000/docs`).

### 3. Start the Frontend (Next.js)
```bash
cd frontend
npm install
npm run dev
```
The web application will be available at `http://localhost:3000`.

---

## Environment Variables

Configure the following environment variables before running the application locally or in production:

| Variable | Location | Purpose |
| :--- | :--- | :--- |
| `GEMINI_API_KEY` | Backend (`.env`) | Authenticates requests to the Google Gemini API |
| `SECRET_KEY` | Backend (`.env`) | Secret key used to sign and verify JWT session tokens |
| `DATABASE_URL` | Backend (`.env`) | SQLite database connection path |
| `NEXT_PUBLIC_API_URL` | Frontend (`.env.local`) | Base URL of the FastAPI backend |

---

## API Endpoints Reference

| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :--- |
| `POST` | `/auth/register` | Create a new user account | No |
| `POST` | `/auth/login` | Authenticate user credentials and return a JWT token | No |
| `GET` / `POST` | `/memories` | List or create personal user memories | Yes |
| `PATCH` / `DELETE` | `/memories/{id}` | Update or remove a personal memory | Yes |
| `GET` / `POST` | `/chats` | List user chat sessions or start a new thread | Yes |
| `POST` | `/chats/{id}/messages` | Send a message and receive a Gemini response | Yes |

---

## Cloud Deployment Guide

### Frontend Deployment (Vercel)
1. Import the GitHub repository into **Vercel**.
2. Set the **Root Directory** to `frontend`.
3. Add `NEXT_PUBLIC_API_URL` pointing to your live Render backend URL.
4. Deploy the application.

### Backend Deployment (Render)
1. Create a new **Web Service** on **Render** connected to your repository.
2. Set the **Root Directory** to `backend`.
3. Set the start command to `uvicorn main:app --host 0.0.0.0 --port $PORT`.
4. Configure `GEMINI_API_KEY`, `SECRET_KEY`, and `DATABASE_URL` in Render's environment settings.

---

## Troubleshooting

- **Slow first request (30–50 seconds):** Render's free tier spins down idle services after 15 minutes of inactivity. Wait for the container to wake up and retry your request.
- **401 Unauthorized errors:** Ensure a valid `Authorization: Bearer <token>` header is included and that `SECRET_KEY` remains consistent across server restarts.
- **CORS errors in the browser:** Confirm that your Vercel frontend domain (and `http://localhost:3000` for local dev) is included in FastAPI's `CORSMiddleware` allowed origins.

---

## Author

Built by **Mdyasin2005** — [github.com/Mdyasin2005](https://github.com/Mdyasin2005).
