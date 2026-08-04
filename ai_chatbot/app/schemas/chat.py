from pydantic import BaseModel
from typing import Optional, List, Any
from datetime import datetime

class HistoryMessage(BaseModel):
    role: str  # 'user' or 'assistant'
    content: str

class FileAttachment(BaseModel):
    name: str
    type: str
    data: str  # Base64 string

class DocumentPayload(BaseModel):
    filename: str
    mime_type: str
    data: str  # Base64 string

class ChatRequest(BaseModel):
    message: str
    user_role: Optional[str] = "COMPANY_ADMIN"
    tenant_id: Optional[str] = ""
    user_id: Optional[str] = ""  # Logged-in user's UUID
    model: Optional[str] = "groq/llama-3.3-70b-versatile"
    history: Optional[List[HistoryMessage]] = []
    file: Optional[FileAttachment] = None
    files: Optional[List[FileAttachment]] = []
    session_id: Optional[str] = None  # Active persistent session ID
    is_admin_portal: Optional[bool] = False  # Differentiates AI Command Center and Super Admin Drawer

class ChatResponse(BaseModel):
    user_message: str
    response: str
    has_document: bool = False
    document: Optional[DocumentPayload] = None
    model: Optional[str] = None
    user_role: Optional[str] = None
    tenant_id: Optional[str] = None
    session_id: Optional[str] = None
    session_title: Optional[str] = None

class SessionItem(BaseModel):
    id: str
    tenant_id: Optional[str] = None
    user_id: Optional[str] = None
    user_role: str
    title: str
    is_admin_portal: bool = False
    created_at: Any
    updated_at: Any

class SessionListResponse(BaseModel):
    sessions: List[SessionItem]

class ChatMessageResponse(BaseModel):
    id: str
    role: str
    content: str
    has_document: bool
    document: Optional[DocumentPayload] = None
    created_at: Any

class SessionMessagesResponse(BaseModel):
    messages: List[ChatMessageResponse]

class CreateSessionRequest(BaseModel):
    tenant_id: Optional[str] = ""
    user_id: Optional[str] = ""
    user_role: Optional[str] = "COMPANY_ADMIN"
    is_admin_portal: Optional[bool] = False