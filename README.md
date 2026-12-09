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

- **Web Application (Frontend):** `https://black-bull-ai001.vercel.app/`
- **Interactive API Docs (Swagger UI):** `https://blackbull-ai.onrender.com/docs`
- **Source Code:** [github.com/Mdyasin2005/BlackBull-Ai](https://github.com/Mdyasin2005/BlackBull-Ai)

> **Cold-Start Notice:** The backend API is hosted on Render's free tier, which spins down after 15 minutes of inactivity. The first login or chat request after an idle period may take **30–50 seconds** while the container wakes up; subsequent requests respond in real time.

---

## Table of Contents

1. [Overview](#overview)
2. [Core Features](#core-features)
3. [System Architecture](#system-architecture)
4. [Tech Stack](#tech-stack)
5. [Project Structure](#project-structure)
6. [Local Development Setup](#local-development-setup)
7. [Environment Variables](#environment-variables)
8. [API Endpoints Reference](#api-endpoints-reference)
9. [Cloud Deployment Guide](#cloud-deployment-guide)
10. [Troubleshooting](#troubleshooting)
11. [Author](#author)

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

```text
┌─────────────────────────────┐         HTTPS / REST (JSON + JWT)        ┌────────────────────────────────────┐
│      Next.js Frontend       │ ───────────────────────────────────────► │          FastAPI Backend           │
│      (Hosted on Vercel)     │ ◄─────────────────────────────────────── │         (Hosted on Render)         │
└─────────────────────────────┘            CORS-Protected Responses      └─────────────────┬──────────────────┘
                                                                                           │
                                                            ┌──────────────────────────────┼──────────────────────────────┐
                                                            ▼                                                             ▼
                                             ┌──────────────────────────────┐                              ┌──────────────────────────────┐
                                             │       SQLite Database        │                              │      Google Gemini API       │
                                             │ • Users & Hashed Passwords   │                              │ • Prompt + Memory Context    │
                                             │ • Custom User Memories       │                              │ • Real-Time AI Generation    │
                                             │ • Chat Sessions & Messages   │                              └──────────────────────────────┘
                                             └──────────────────────────────┘
