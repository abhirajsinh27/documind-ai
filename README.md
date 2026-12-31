
# DocuMind AI – Multi-Agent RAG & Document Intelligence Platform

An AI-powered document intelligence platform that allows users to upload documents, ask questions, retrieve relevant information, compare documents, extract important details, and generate structured reports using Retrieval-Augmented Generation (RAG) and specialized AI agents.

DocuMind AI combines hybrid document retrieval, LLM-powered analysis, multi-agent orchestration, and conversation memory to provide a more intelligent way to interact with documents.

---

## Overview

Traditional document chatbots generally focus on answering questions from uploaded files.

DocuMind AI goes further by introducing a multi-agent architecture. A Supervisor Agent understands each user request and selects the appropriate specialist agents to complete the task.

The platform supports both individual agent execution and sequential multi-agent workflows, where specialist agents can share findings before a final response is generated.

## Key Features

- **Document Management:** Upload and manage PDF documents inside workspaces.
- **RAG-Based Question Answering:** Ask questions and receive answers grounded in uploaded document content.
- **Hybrid Retrieval:** Combine semantic search and BM25 keyword retrieval.
- **Reciprocal Rank Fusion:** Combine retrieval rankings using RRF.
- **Cross-Encoder Reranking:** Improve the relevance of retrieved document chunks.
- **Multi-Agent Orchestration:** Use a Supervisor Agent to select specialist agents.
- **Research Agent:** Answer questions and investigate document content.
- **Comparison Agent:** Compare documents and identify similarities, differences, and conflicting information.
- **Extraction Agent:** Extract dates, amounts, entities, facts, and tasks.
- **Report Agent:** Generate structured reports from document evidence.
- **Agent-to-Agent Context Sharing:** Pass earlier agent findings to subsequent agents.
- **Conversation Memory:** Use recent conversation messages as context.
- **Execution Tracking:** Store agent execution status, steps, duration, and errors.
- **Source References:** Display supporting document information with generated answers.
- **Authentication:** Secure application access using JWT authentication.

---

## System Architecture

```text
                   React Frontend
                         |
                         v
                    FastAPI Backend
                         |
             Authentication & Workspaces
                         |
                         v
                  Document Processing
                         |
              Text Extraction & Chunking
                         |
                         v
                 Embedding Generation
                         |
                         v
                 FAISS Vector Storage
                         |
                         v
                  Retrieval Pipeline
                         |
              +----------+----------+
              |                     |
         Semantic Search        BM25 Search
              |                     |
              +----------+----------+
                         |
                         v
               Reciprocal Rank Fusion
                         |
                         v
                Cross-Encoder Reranking
                         |
                         v
                  Retrieved Context
                         |
                         v
                 Supervisor Agent
                         |
              Specialist Agent Selection
                         |
          +--------------+--------------+
          |              |              |
          v              v              v
       Research      Comparison      Extraction
        Agent          Agent          Agent
          |              |              |
          +--------------+--------------+
                         |
                    Report Agent
                         |
                         v
                 Final Synthesis
                         |
                         v
                  Gemini LLM
                         |
                         v
                Final Answer & Sources
                         |
                         v
                 React Chat Interface
```

*The specialist agents are executed sequentially when a request requires multiple agents. The final synthesis stage combines their findings.*

---

## Multi-Agent Architecture

DocuMind AI uses LangGraph to orchestrate its agent workflow.

### 1. Supervisor Agent

The Supervisor Agent acts as the coordinator.

Responsibilities:

- Understand the user's request.
- Classify the task.
- Select appropriate specialist agents.
- Determine the execution order.
- Create an execution plan.

### 2. Research Agent

Responsible for:

- Answering questions about uploaded documents.
- Finding relevant document evidence.
- Explaining document contents.
- Providing source-backed findings.

### 3. Comparison Agent

Responsible for:

- Comparing multiple documents.
- Identifying similarities and differences.
- Finding conflicting information.
- Highlighting missing information.

### 4. Extraction Agent

Responsible for extracting structured information, including:

- Names and entities.
- Dates.
- Financial amounts.
- Important facts.
- Tasks and action items.

### 5. Report Agent

Responsible for generating structured reports containing:

- Executive summaries.
- Background and context.
- Key findings.
- Detailed analysis.
- Risks.
- Recommendations.
- Conclusions.

### 6. Final Synthesis

When multiple agents are selected, their findings are combined into a final response using Gemini.

This allows DocuMind AI to handle requests that require more than one type of document analysis.

---

## RAG Pipeline

The application uses a hybrid Retrieval-Augmented Generation pipeline.

### Retrieval Process

1. Extract text from uploaded PDF documents.
2. Divide extracted content into smaller chunks.
3. Generate embeddings using Sentence Transformers.
4. Store and search document vectors using FAISS.
5. Retrieve relevant chunks through semantic search.
6. Retrieve keyword-matching chunks using BM25.
7. Combine rankings using Reciprocal Rank Fusion (RRF).
8. Rerank candidate chunks using a Cross-Encoder.
9. Pass relevant context to Gemini.
10. Generate an answer grounded in retrieved document information.

### Retrieval Technologies

| Component       | Technology             |
| --------------- | ---------------------- |
| Embeddings      | Sentence Transformers  |
| Embedding Model | all-MiniLM-L6-v2       |
| Vector Search   | FAISS                  |
| Keyword Search  | BM25                   |
| Rank Fusion     | Reciprocal Rank Fusion |
| Reranking       | Cross-Encoder          |
| LLM             | Google Gemini          |

---

## Technology Stack

### Frontend

- React
- Vite
- Tailwind CSS
- React Router
- Lucide React

### Backend

- Python
- FastAPI
- SQLAlchemy
- Pydantic
- LangGraph

### AI & Machine Learning

- Google Gemini API
- Sentence Transformers
- FAISS
- BM25
- Cross-Encoder Reranking

### Database & Storage

- PostgreSQL
- SQLAlchemy ORM
- FAISS persisted vector indexes
- JSON-based execution metadata

### Authentication & Development

- JWT Authentication
- Git
- GitHub
- Postman

---

## Conversation Memory & Execution Tracking

DocuMind AI maintains recent conversation context to support follow-up questions.

Conversation history is retrieved from PostgreSQL and used as context during agent execution.

The application also maintains agent execution records containing:

- Task type.
- Selected specialist agents.
- Execution status.
- Execution steps.
- Error information.
- Start and completion timestamps.
- Execution duration.
- Associated conversation and assistant message.

Successful executions are linked to their corresponding assistant messages. Failed executions are also persisted for later inspection.

---

## Project Structure

### Backend

```text
backend/
├── app/
│   ├── agents/
│   │   ├── state.py
│   │   ├── prompts.py
│   │   ├── supervisor.py
│   │   ├── graph.py
│   │   ├── research_agent.py
│   │   ├── comparison_agent.py
│   │   ├── extraction_agent.py
│   │   ├── report_agent.py
│   │   └── tools/
│   │       └── document_search.py
│   │
│   ├── core/
│   ├── db/
│   ├── models/
│   ├── schemas/
│   ├── services/
│   │   └── document_processing/
│   │
│   └── api/
│       ├── dependencies.py
│       └── routes/
│           ├── auth.py
│           ├── workspaces.py
│           ├── documents.py
│           ├── chat.py
│           └── dashboard.py
│
├── migrations/
├── storage/
├── main.py
└── requirements.txt
```

### Frontend

```text
frontend/
└── src/
    ├── assets/
    ├── components/
    │   ├── common/
    │   ├── layout/
    │   └── ui/
    │
    ├── context/
    ├── hooks/
    ├── layouts/
    │
    ├── pages/
    │   ├── auth/
    │   ├── dashboard/
    │   ├── workspaces/
    │   ├── documents/
    │   └── chat/
    │
    ├── services/
    ├── utils/
    ├── App.jsx
    ├── index.css
    └── main.jsx
```

---

## Getting Started

### Prerequisites

Install the following before running the application:

- Python 3.10 or a compatible version required by the project dependencies.
- Node.js and npm.
- PostgreSQL.
- Google Gemini API key.

### 1. Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd YOUR_PROJECT_FOLDER
```

### 2. Backend Setup

Navigate to the backend:

```bash
cd backend
```

Create a virtual environment:

```bash
python -m venv venv
```

Activate it on Windows:

```powershell
.\venv\Scripts\Activate.ps1
```

Install dependencies:

```bash
pip install -r requirements.txt
```

### 3. Environment Configuration

Create a `.env` file inside the backend directory.

Add the environment variables required by your application configuration.

At minimum, configure your Gemini API key:

```env
GEMINI_API_KEY=your_gemini_api_key
```

Also configure your PostgreSQL connection, authentication secrets, and other settings according to `app/core/config.py`.

Never commit your actual API keys, passwords, or secret values.

### 4. Database Setup

Create your PostgreSQL database and configure its connection string.

Run database migrations:

```bash
alembic upgrade head
```

### 5. Start the Backend

From the backend directory:

```bash
uvicorn main:app --reload
```

The backend will run at:

```text
http://127.0.0.1:8000
```

FastAPI documentation:

```text
http://127.0.0.1:8000/docs
```

### 6. Frontend Setup

Open another terminal:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Configure the frontend API URL according to your existing API service configuration.

Start the development server:

```bash
npm run dev
```

Open the local frontend URL displayed by Vite.

---

## Application Workflow

1. Register or log in.
2. Create a workspace.
3. Upload PDF documents.
4. Allow document processing and indexing to complete.
5. Open the workspace chat.
6. Ask a question or request document analysis.
7. The Supervisor Agent determines the appropriate workflow.
8. Specialist agents retrieve and analyze relevant document content.
9. Multiple agents share findings when required.
10. Gemini generates the final response.
11. View supporting sources and agent execution details.

---

## Future Improvements

Potential future enhancements include:

- Streaming agent execution progress.
- Improved document parsing for additional file formats.
- Advanced evaluation of RAG response quality.
- More detailed agent observability.
- Deployment and production optimization.
- Enhanced document intelligence capabilities.

---

## Project Goals

DocuMind AI was developed to explore and implement practical applications of:

- Retrieval-Augmented Generation (RAG).
- Hybrid information retrieval.
- Vector databases and semantic search.
- LLM-powered document analysis.
- Multi-agent systems.
- LangGraph orchestration.
- Conversation memory.
- AI application development using Python and React.

The goal is to build a practical document intelligence platform that demonstrates how multiple AI components can work together to solve real-world document analysis problems.

---

**DocuMind AI – Turning documents into actionable intelligence.**
