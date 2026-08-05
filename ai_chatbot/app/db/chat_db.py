import os
import uuid
import psycopg2
from psycopg2.extras import RealDictCursor
from typing import Dict, Any, List, Optional
from app.db.engine import db_url_clean

def get_db_connection():
    """
    Returns a fresh connection to the PostgreSQL database.
    """
    return psycopg2.connect(db_url_clean)

def init_chat_tables():
    """
    Creates chat_sessions and chat_messages tables if they don't already exist,
    and runs migrations to add is_admin_portal support.
    """
    conn = get_db_connection()
    try:
        with conn.cursor() as cur:
            # 1. Chat Sessions Table
            cur.execute("""
                CREATE TABLE IF NOT EXISTS chat_sessions (
                    id VARCHAR(64) PRIMARY KEY,
                    tenant_id VARCHAR(64) REFERENCES tenants(id) ON DELETE SET NULL,
                    user_id VARCHAR(64) REFERENCES users(id) ON DELETE SET NULL,
                    user_role VARCHAR(64) NOT NULL DEFAULT 'COMPANY_ADMIN',
                    title VARCHAR(255) NOT NULL DEFAULT 'New Session',
                    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
                    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
                );
            """)
            # Migration: add is_admin_portal column if missing
            cur.execute("""
                ALTER TABLE chat_sessions 
                ADD COLUMN IF NOT EXISTS is_admin_portal BOOLEAN DEFAULT FALSE;
            """)
            
            # 2. Chat Messages Table
            cur.execute("""
                CREATE TABLE IF NOT EXISTS chat_messages (
                    id VARCHAR(64) PRIMARY KEY,
                    session_id VARCHAR(64) NOT NULL REFERENCES chat_sessions(id) ON DELETE CASCADE,
                    role VARCHAR(32) NOT NULL, -- 'user' or 'assistant'
                    content TEXT NOT NULL,
                    has_document BOOLEAN DEFAULT FALSE,
                    document_filename VARCHAR(255),
                    document_mime_type VARCHAR(64),
                    document_data TEXT,
                    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
                );
            """)
            conn.commit()
    except Exception as e:
        conn.rollback()
        raise e
    finally:
        conn.close()

def create_chat_session(
    tenant_id: Optional[str], 
    user_id: Optional[str], 
    user_role: str, 
    title: str = "New Session",
    is_admin_portal: bool = False
) -> Dict[str, Any]:
    """
    Inserts a new chat session and returns it.
    """
    session_id = str(uuid.uuid4())
    conn = get_db_connection()
    try:
        with conn.cursor(cursor_factory=RealDictCursor) as cur:
            t_id = tenant_id if tenant_id and tenant_id.strip() else None
            u_id = user_id if user_id and user_id.strip() else None

            cur.execute(
                """
                INSERT INTO chat_sessions (id, tenant_id, user_id, user_role, title, is_admin_portal)
                VALUES (%s, %s, %s, %s, %s, %s)
                RETURNING id, tenant_id, user_id, user_role, title, is_admin_portal, created_at, updated_at;
                """,
                (session_id, t_id, u_id, user_role, title, is_admin_portal)
            )
            row = cur.fetchone()
            conn.commit()
            return dict(row) if row else {}
    except Exception as e:
        conn.rollback()
        raise e
    finally:
        conn.close()

def get_user_chat_sessions(
    tenant_id: Optional[str], 
    user_id: Optional[str],
    is_admin_portal: bool = False
) -> List[Dict[str, Any]]:
    """
    Returns list of chat sessions filtered by tenant_id, user_id, and is_admin_portal ordered by updated_at DESC.
    """
    conn = get_db_connection()
    try:
        with conn.cursor(cursor_factory=RealDictCursor) as cur:
            t_id = tenant_id if tenant_id and tenant_id.strip() else None
            u_id = user_id if user_id and user_id.strip() else None

            if u_id:
                cur.execute(
                    """
                    SELECT id, tenant_id, user_id, user_role, title, is_admin_portal, created_at, updated_at
                    FROM chat_sessions
                    WHERE user_id = %s AND is_admin_portal = %s
                    ORDER BY updated_at DESC;
                    """,
                    (u_id, is_admin_portal)
                )
            elif t_id:
                cur.execute(
                    """
                    SELECT id, tenant_id, user_id, user_role, title, is_admin_portal, created_at, updated_at
                    FROM chat_sessions
                    WHERE tenant_id = %s AND is_admin_portal = %s
                    ORDER BY updated_at DESC;
                    """,
                    (t_id, is_admin_portal)
                )
            else:
                cur.execute(
                    """
                    SELECT id, tenant_id, user_id, user_role, title, is_admin_portal, created_at, updated_at
                    FROM chat_sessions
                    WHERE is_admin_portal = %s
                    ORDER BY updated_at DESC;
                    """,
                    (is_admin_portal,)
                )
            rows = cur.fetchall()
            return [dict(r) for r in rows] if rows else []
    finally:
        conn.close()

def get_session_messages(session_id: str) -> List[Dict[str, Any]]:
    """
    Returns all messages for a session ordered by created_at ASC.
    """
    conn = get_db_connection()
    try:
        with conn.cursor(cursor_factory=RealDictCursor) as cur:
            cur.execute(
                """
                SELECT id, session_id, role, content, has_document, document_filename, document_mime_type, document_data, created_at
                FROM chat_messages
                WHERE session_id = %s
                ORDER BY created_at ASC;
                """,
                (session_id,)
            )
            rows = cur.fetchall()
            return [dict(r) for r in rows] if rows else []
    finally:
        conn.close()

def save_chat_message(
    session_id: str,
    role: str,
    content: str,
    has_document: bool = False,
    document_filename: Optional[str] = None,
    document_mime_type: Optional[str] = None,
    document_data: Optional[str] = None
) -> Dict[str, Any]:
    """
    Saves a single chat message to chat_messages table and updates session's updated_at timestamp.
    """
    msg_id = str(uuid.uuid4())
    conn = get_db_connection()
    try:
        with conn.cursor(cursor_factory=RealDictCursor) as cur:
            cur.execute(
                """
                INSERT INTO chat_messages (id, session_id, role, content, has_document, document_filename, document_mime_type, document_data)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
                RETURNING id, session_id, role, content, has_document, document_filename, document_mime_type, created_at;
                """,
                (msg_id, session_id, role, content, has_document, document_filename, document_mime_type, document_data)
            )
            row = cur.fetchone()
            
            # Update updated_at of the parent session
            cur.execute(
                """
                UPDATE chat_sessions
                SET updated_at = NOW()
                WHERE id = %s;
                """,
                (session_id,)
            )
            conn.commit()
            return dict(row) if row else {}
    except Exception as e:
        conn.rollback()
        raise e
    finally:
        conn.close()

def update_session_title_if_needed(session_id: str, first_user_message: str):
    """
    Updates the session title if it is currently 'New Session'.
    Title is derived from the first 5-6 words of the user's initial message.
    """
    if not first_user_message:
        return
        
    conn = get_db_connection()
    try:
        with conn.cursor() as cur:
            cur.execute("SELECT title FROM chat_sessions WHERE id = %s;", (session_id,))
            row = cur.fetchone()
            if row and row[0] == "New Session":
                # Compute new title from first few words
                words = first_user_message.strip().split()
                new_title = " ".join(words[:6])
                if len(words) > 6:
                    new_title += "..."
                if not new_title:
                    new_title = "New Session"
                
                cur.execute(
                    """
                    UPDATE chat_sessions
                    SET title = %s, updated_at = NOW()
                    WHERE id = %s;
                    """,
                    (new_title, session_id)
                )
                conn.commit()
    except Exception as e:
        conn.rollback()
        raise e
    finally:
        conn.close()
