import psycopg2
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from typing import Optional
from app.schemas.chat import (
    ChatRequest, ChatResponse, DocumentPayload, 
    SessionListResponse, SessionItem, ChatMessageResponse, 
    SessionMessagesResponse, CreateSessionRequest
)
from app.agent.executor import run_agent
from app.db.chat_db import (
    init_chat_tables, create_chat_session, get_user_chat_sessions, 
    get_session_messages, save_chat_message, update_session_title_if_needed,
    get_db_connection
)

app = FastAPI(
    title="BuildFlow ERP AI Copilot Agent",
    description="Production-ready Multi-Provider Agent service for ERP Database Automation powered by LiteLLM",
    version="1.0.0",
)

# Enable CORS for Next.js frontend applications
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize persistent tables on application startup
@app.on_event("startup")
def startup_event():
    init_chat_tables()

AVAILABLE_MODELS = [
    # Free / Freemium Models
    {"id": "groq/llama-3.3-70b-versatile", "name": "Llama 3.3 70B", "provider": "Groq", "tier": "Free"},
    {"id": "groq/llama-3.1-8b-instant", "name": "Llama 3.1 8B Instant", "provider": "Groq", "tier": "Free"},
    {"id": "groq/mixtral-8x7b-32768", "name": "Mixtral 8x7B", "provider": "Groq", "tier": "Free"},
    {"id": "groq/compound", "name": "Compound", "provider": "Groq", "tier": "Free"},
    {"id": "groq/compound-mini", "name": "Compound Mini", "provider": "Groq", "tier": "Free"},
    {"id": "groq/qwen/qwen3.6-27b", "name": "Qwen 3.6 27B", "provider": "Groq", "tier": "Free"},
    {"id": "groq/openai/gpt-oss-20b", "name": "GPT OSS 20B", "provider": "Groq", "tier": "Free"},
    {"id": "openrouter/meta-llama/llama-3.3-70b-instruct", "name": "Llama 3.3 70B Instruct", "provider": "OpenRouter", "tier": "Free"},
    {"id": "openrouter/google/gemini-2.0-flash-lite-001", "name": "Gemini 2.0 Flash Lite", "provider": "OpenRouter", "tier": "Free"},
    {"id": "openrouter/deepseek/deepseek-r1", "name": "DeepSeek R1", "provider": "OpenRouter", "tier": "Free"},
    {"id": "openrouter/mistralai/mistral-7b-instruct", "name": "Mistral 7B Instruct", "provider": "OpenRouter", "tier": "Free"},
    {"id": "openrouter/google/gemma-4-31b-it:free", "name": "Gemma 4 31B IT", "provider": "OpenRouter", "tier": "Free"},
    {"id": "openrouter/google/gemma-4-26b-a4b-it:free", "name": "Gemma 4 26B A4B IT", "provider": "OpenRouter", "tier": "Free"},
    {"id": "openrouter/openai/gpt-oss-20b:free", "name": "GPT OSS 20B", "provider": "OpenRouter", "tier": "Free"},
    {"id": "openrouter/nvidia/nemotron-3-ultra-550b-a55b:free", "name": "Nemotron 3 Ultra 550B", "provider": "OpenRouter", "tier": "Free"},
    {"id": "openrouter/nvidia/nemotron-3-super-120b-a12b:free", "name": "Nemotron 3 Super 120B", "provider": "OpenRouter", "tier": "Free"},
    # Flagship Paid Models
    {"id": "openai/gpt-4o", "name": "GPT-4o", "provider": "OpenAI", "tier": "Paid"},
    {"id": "openai/gpt-4o-mini", "name": "GPT-4o Mini", "provider": "OpenAI", "tier": "Paid"},
    {"id": "anthropic/claude-3-5-sonnet-20241022", "name": "Claude 3.5 Sonnet", "provider": "Anthropic", "tier": "Paid"},
    {"id": "gemini/gemini-1.5-pro", "name": "Gemini 1.5 Pro", "provider": "Google Gemini", "tier": "Paid"},
    {"id": "gemini/gemini-1.5-flash", "name": "Gemini 1.5 Flash", "provider": "Google Gemini", "tier": "Paid"},
]

@app.get("/")
def home():
    return {
        "service": "BuildFlow ERP AI Copilot Agent",
        "status": "running",
        "version": "1.0.0",
    }

@app.get("/models")
def get_models():
    return {
        "models": AVAILABLE_MODELS,
        "default": "groq/llama-3.3-70b-versatile"
    }

@app.get("/sessions", response_model=SessionListResponse)
def list_sessions(tenant_id: Optional[str] = None, user_id: Optional[str] = None, is_admin_portal: bool = False):
    try:
        sessions = get_user_chat_sessions(tenant_id, user_id, is_admin_portal)
        items = []
        for s in sessions:
            items.append(SessionItem(
                id=s["id"],
                tenant_id=s["tenant_id"],
                user_id=s["user_id"],
                user_role=s["user_role"],
                title=s["title"],
                is_admin_portal=s.get("is_admin_portal", False),
                created_at=s["created_at"].isoformat() if hasattr(s["created_at"], "isoformat") else str(s["created_at"]),
                updated_at=s["updated_at"].isoformat() if hasattr(s["updated_at"], "isoformat") else str(s["updated_at"])
            ))
        return SessionListResponse(sessions=items)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/sessions", response_model=SessionItem)
def create_session(request: CreateSessionRequest):
    try:
        s = create_chat_session(
            request.tenant_id, 
            request.user_id, 
            request.user_role or "COMPANY_ADMIN",
            is_admin_portal=request.is_admin_portal or False
        )
        return SessionItem(
            id=s["id"],
            tenant_id=s["tenant_id"],
            user_id=s["user_id"],
            user_role=s["user_role"],
            title=s["title"],
            is_admin_portal=s.get("is_admin_portal", False),
            created_at=s["created_at"].isoformat() if hasattr(s["created_at"], "isoformat") else str(s["created_at"]),
            updated_at=s["updated_at"].isoformat() if hasattr(s["updated_at"], "isoformat") else str(s["updated_at"])
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/sessions/{session_id}/messages", response_model=SessionMessagesResponse)
def get_messages(session_id: str):
    try:
        msgs = get_session_messages(session_id)
        items = []
        for m in msgs:
            doc = None
            if m["has_document"] and m["document_data"]:
                doc = DocumentPayload(
                    filename=m["document_filename"] or "Report.pdf",
                    mime_type=m["document_mime_type"] or "application/pdf",
                    data=m["document_data"]
                )
            items.append(ChatMessageResponse(
                id=m["id"],
                role=m["role"],
                content=m["content"],
                has_document=m["has_document"],
                document=doc,
                created_at=m["created_at"].isoformat() if hasattr(m["created_at"], "isoformat") else str(m["created_at"])
            ))
        return SessionMessagesResponse(messages=items)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/chat", response_model=ChatResponse)
def chat(request: ChatRequest):
    has_files = (request.files and len(request.files) > 0) or request.file is not None
    if not (request.message and request.message.strip()) and not has_files:
        raise HTTPException(status_code=400, detail="Message or file attachment is required.")
        
    try:
        # 1. Resolve or auto-create persistent chat session
        session_id = request.session_id
        if not session_id:
            s = create_chat_session(
                request.tenant_id, 
                request.user_id, 
                request.user_role or "COMPANY_ADMIN",
                is_admin_portal=request.is_admin_portal or False
            )
            session_id = s["id"]
            
        # 2. Derive & update session title based on the first user message if needed
        if request.message and request.message.strip():
            update_session_title_if_needed(session_id, request.message)

        # 3. Save user message to database
        user_prompt_text = request.message or ""
        if not user_prompt_text and has_files:
            file_names = []
            if request.files:
                file_names.extend([f.name for f in request.files])
            if request.file and request.file.name not in file_names:
                file_names.append(request.file.name)
            user_prompt_text = f"Attached files: {', '.join(file_names)}"
            
        save_chat_message(
            session_id=session_id,
            role="user",
            content=user_prompt_text
        )

        # 4. Fetch full historical message context from PostgreSQL database to keep conversation state persistent
        db_history = get_session_messages(session_id)
        # Exclude the very last user message we just inserted to avoid double-feeding
        history_list = []
        for m in db_history[:-1]:
            history_list.append({
                "role": m["role"],
                "content": m["content"]
            })
        
        # 5. Extract file attachments payload
        files_payload = []
        if request.files:
            files_payload.extend([f.dict() for f in request.files])
        if request.file and not any(f.get("name") == request.file.name for f in files_payload):
            files_payload.append(request.file.dict())
            
        # 6. Execute AI Agent turn
        response_text, gen_doc, actual_model = run_agent(
            user_message=request.message or "",
            user_role=request.user_role or "COMPANY_ADMIN",
            tenant_id=request.tenant_id or "",
            model=request.model or "groq/llama-3.3-70b-versatile",
            history=history_list,
            file_attachments=files_payload if files_payload else None,
            is_admin_portal=request.is_admin_portal or False
        )
        
        # 7. Save assistant response and optional generated document back to database
        doc_payload = None
        has_doc = False
        doc_filename = None
        doc_mime = None
        doc_data = None
        
        if gen_doc and isinstance(gen_doc, dict) and "data" in gen_doc:
            has_doc = True
            doc_filename = gen_doc.get("filename", "Report.pdf")
            doc_mime = gen_doc.get("mime_type", "application/pdf")
            doc_data = gen_doc.get("data", "")
            doc_payload = DocumentPayload(
                filename=doc_filename,
                mime_type=doc_mime,
                data=doc_data
            )
            
        save_chat_message(
            session_id=session_id,
            role="assistant",
            content=response_text,
            has_document=has_doc,
            document_filename=doc_filename,
            document_mime_type=doc_mime,
            document_data=doc_data
        )

        # Fetch final session details for returned payload
        conn = get_db_connection()
        session_title = "New Session"
        try:
            with conn.cursor() as cur:
                cur.execute("SELECT title FROM chat_sessions WHERE id = %s;", (session_id,))
                row = cur.fetchone()
                if row:
                    session_title = row[0]
        finally:
            conn.close()
            
        return ChatResponse(
            user_message=request.message or "",
            response=response_text,
            has_document=doc_payload is not None,
            document=doc_payload,
            model=actual_model or request.model,
            user_role=request.user_role,
            tenant_id=request.tenant_id,
            session_id=session_id,
            session_title=session_title
        )
    except Exception as e:
        err_msg = str(e)
        if "rate_limit" in err_msg.lower() or "ratelimit" in err_msg.lower():
            return ChatResponse(
                user_message=request.message or "",
                response=f"The selected model ({request.model}) temporarily reached its provider rate limit. Please select another model from the dropdown (such as OpenRouter Llama 3.3 70B or Gemini 2.0 Flash Lite) and try again.",
                has_document=False,
                model=request.model,
                user_role=request.user_role,
                tenant_id=request.tenant_id
            )
        raise HTTPException(status_code=500, detail=err_msg)