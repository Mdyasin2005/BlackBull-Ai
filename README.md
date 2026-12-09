Live Links & ResourcesWeb Application (Frontend): https://black-bull-ai001.vercel.app/Interactive API Docs (Swagger UI): https://blackbull-ai.onrender.com/docsSource Code: github.com/Mdyasin2005/BlackBull-AiCold-Start Notice: The backend API is hosted on Render's free tier, which spins down after 15 minutes of inactivity. The first login or chat request after an idle period may take 30–50 seconds while the container wakes up; subsequent requests respond in real time.Table of ContentsOverviewCore FeaturesSystem ArchitectureHigh-Level FlowCore Layers & Data FlowRequest Lifecycle (Chat Turn)Tech StackProject StructureLocal Development SetupEnvironment VariablesAPI Endpoints ReferenceCloud Deployment GuideTroubleshootingAuthorOverviewBLACK BULL AI is an end-to-end full-stack AI assistant built from scratch without third-party BaaS dependencies. Instead of relying on external authentication or vector database providers, it implements self-contained JWT authentication, SQLite persistence, and a customizable personal memory manager directly inside a FastAPI backend paired with a responsive Next.js frontend.Core Features1. Custom Personal Memory ManagerUser-Controlled Context: Add, view, edit, and delete personal memories directly from the dedicated Memory section in the interface.Persistent Personalization: Stored per user in SQLite and injected into AI prompts so BLACK BULL AI remembers your name, role, preferences, and ongoing projects across separate chat sessions without requiring you to repeat yourself.2. Secure User Accounts & AuthenticationRegistration & Login: Full sign-up and sign-in workflow with salted password hashing (passlib[bcrypt]).Stateless Session Security: Issues signed JSON Web Tokens (python-jose) for authenticated API calls and route protection.3. Persistent Chat HistoryMulti-Session Conversations: Every conversation thread and message is saved to your user profile.Instant Context Restoration: Reopen previous conversations from the sidebar at any time and continue right where you left off.4. Real-Time Gemini AI IntegrationContextual Generation: Connects to the Google Gemini API (google-genai) via FastAPI to generate fast, structured, and context-aware responses enriched by your active conversation history and saved memories.System ArchitectureBLACK BULL AI uses a decoupled client-server architecture where a Next.js web client communicates over HTTPS with a FastAPI backend, assembling user memories and chat history before calling the Google Gemini API.High-Level Flowflowchart LR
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
Core Layers & Data FlowLayerComponent / ServiceResponsibilityKey Data HandledFrontendNext.js (Vercel)Renders chat threads, memory controls, and auth views; sends Bearer tokens on protected requests.JWT access token, UI state, chat & memory viewsBackend APIFastAPI (Render)Validates requests, enforces JWT auth, manages CRUD operations, and orchestrates prompt assembly.Authorization: Bearer <token>, JSON payloadsDatabaseSQLiteStores relational user data locally without external database or BaaS dependencies.Users & hashed passwords, personal memories, sessions & messagesAI EngineGoogle Gemini APIGenerates context-aware completions using system instructions, saved memories, and recent turns.System context, user memories, conversation historyRequest Lifecycle (Chat Turn)Authenticate: The client sends a chat prompt with a signed JWT (python-jose) to FastAPI.Load Context: FastAPI verifies the user, fetches saved personal memories and recent thread messages from SQLite, and merges them into the prompt context.Generate Reply: FastAPI calls the Google Gemini API (google-genai) with the assembled context.Persist & Return: Both the user prompt and AI reply are saved to SQLite and returned as JSON to the Next.js frontend.Tech StackCategoryTechnologiesFrontendNext.js, React, TypeScript / JavaScript, Tailwind CSSBackendPython 3.12+, FastAPI, Uvicorn, passlib[bcrypt], python-joseDatabaseSQLiteAI & CloudGoogle Gemini API (google-genai), Vercel (Frontend), Render (Backend)Project StructureBlackBull-Ai/
├── frontend/          # Next.js web application (UI, auth state, chat & memory views)
├── backend/           # FastAPI app, JWT auth, memory & chat routes, SQLite models
└── README.md          # Project documentation
Local Development Setup1. Clone the Repositorygit clone https://github.com/Mdyasin2005/BlackBull-Ai.git
cd BlackBull-Ai
2. Start the Backend (FastAPI)cd backend
python -m venv .venv
source .venv/bin/activate   # On Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload
The API will be available at http://localhost:8000 (Swagger UI at http://localhost:8000/docs).3. Start the Frontend (Next.js)cd frontend
npm install
npm run dev
The web application will be available at http://localhost:3000.Environment VariablesConfigure the following environment variables before running the application locally or in production:VariableLocationPurposeGEMINI_API_KEYBackend (.env)Authenticates requests to the Google Gemini APISECRET_KEYBackend (.env)Secret key used to sign and verify JWT session tokensDATABASE_URLBackend (.env)SQLite database connection pathNEXT_PUBLIC_API_URLFrontend (.env.local)Base URL of the FastAPI backendAPI Endpoints ReferenceMethodEndpointDescriptionAuth RequiredPOST/auth/registerCreate a new user accountNoPOST/auth/loginAuthenticate user credentials and return a JWT tokenNoGET / POST/memoriesList or create personal user memoriesYesPATCH / DELETE/memories/{id}Update or remove a personal memoryYesGET / POST/chatsList user chat sessions or start a new threadYesPOST/chats/{id}/messagesSend a message and receive a Gemini responseYesCloud Deployment GuideFrontend Deployment (Vercel)Import the GitHub repository into Vercel.Set the Root Directory to frontend.Add NEXT_PUBLIC_API_URL pointing to your live Render backend URL.Deploy the application.Backend Deployment (Render)Create a new Web Service on Render connected to your repository.Set the Root Directory to backend.Set the start command to uvicorn main:app --host 0.0.0.0 --port $PORT.Configure GEMINI_API_KEY, SECRET_KEY, and DATABASE_URL in Render's environment settings.TroubleshootingSlow first request (30–50 seconds): Render's free tier spins down idle services after 15 minutes of inactivity. Wait for the container to wake up and retry your request.401 Unauthorized errors: Ensure a valid Authorization: Bearer <token> header is included and that SECRET_KEY remains consistent across server restarts.CORS errors in the browser: Confirm that your Vercel frontend domain (and http://localhost:3000 for local dev) is included in FastAPI's CORSMiddleware allowed origins.AuthorBuilt by Mdyasin2005 — github.com/Mdyasin2005.
