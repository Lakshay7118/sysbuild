import os
import json
import base64
import re
import time
from typing import Dict, Any, List, Optional, Tuple
import litellm
from dotenv import load_dotenv
from app.security.rbac import get_authorized_tables
from app.db.engine import metadata
from app.agent.tools import (
    tool_list_authorized_tables,
    tool_get_table_schema,
    tool_execute_read_query,
    tool_generate_pdf_document
)
from app.utils.file_processor import (
    is_vision_supported_model,
    is_image_file,
    extract_text_from_file
)

load_dotenv()

# Set env vars for LiteLLM resolution if present
if os.getenv("OPENROUTER_API_KEY"):
    os.environ["OPENROUTER_API_KEY"] = os.getenv("OPENROUTER_API_KEY")
if os.getenv("GROQ_API_KEY"):
    os.environ["GROQ_API_KEY"] = os.getenv("GROQ_API_KEY")

AGENT_TOOLS = [
    {
        "type": "function",
        "function": {
            "name": "list_authorized_tables",
            "description": "Lists all database tables authorized for the current user.",
            "parameters": {
                "type": "object",
                "properties": {},
                "required": []
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "get_table_schema",
            "description": "Gets column names, data types, and primary/foreign keys for database tables.",
            "parameters": {
                "type": "object",
                "properties": {
                    "table_names": {
                        "type": "array",
                        "items": {"type": "string"},
                        "description": "List of database table names to inspect."
                    }
                },
                "required": ["table_names"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "execute_read_query",
            "description": "Executes a single read-only SELECT SQL query against authorized database tables.",
            "parameters": {
                "type": "object",
                "properties": {
                    "query": {
                        "type": "string",
                        "description": "A valid SELECT SQL query."
                    }
                },
                "required": ["query"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "generate_pdf_document",
            "description": "Converts markdown report text into a downloadable PDF document for the user.",
            "parameters": {
                "type": "object",
                "properties": {
                    "markdown_content": {
                        "type": "string",
                        "description": "Full markdown content of the report to convert into PDF."
                    },
                    "document_title": {
                        "type": "string",
                        "description": "Title of the document (e.g. Daily Progress Report, BOQ Summary)."
                    }
                },
                "required": ["markdown_content", "document_title"]
            }
        }
    }
]

def run_agent(
    user_message: str, 
    user_role: str = "COMPANY_ADMIN", 
    tenant_id: str = "",
    model: str = "groq/llama-3.3-70b-versatile",
    history: Optional[List[Dict[str, str]]] = None,
    file_attachments: Optional[List[Dict[str, str]]] = None,
    max_turns: int = 6,
    is_admin_portal: bool = False
) -> Tuple[str, Optional[Dict[str, str]], str]:
    """
    Native Agent Execution Loop using LiteLLM supporting multi-file attachments.
    Returns: Tuple[response_text, generated_pdf_document_dict, active_model]
    """
    active_model = model or "groq/llama-3.3-70b-versatile"
    generated_document: Optional[Dict[str, str]] = None
    
    # Process multi-file attachments if present
    final_user_content: Any = user_message
    
    if file_attachments:
        image_files = []
        doc_sections = []
        
        for f in file_attachments:
            f_name = f.get("name", "file")
            f_type = f.get("type", "")
            f_b64 = f.get("data", "")
            
            if is_image_file(f_name, f_type):
                image_files.append((f_name, f_type, f_b64))
            else:
                try:
                    if "," in f_b64:
                        raw_bytes = base64.b64decode(f_b64.split(",")[1])
                    else:
                        raw_bytes = base64.b64decode(f_b64)
                except Exception:
                    raw_bytes = f_b64.encode("utf-8")
                    
                extracted = extract_text_from_file(raw_bytes, f_name, f_type)
                doc_sections.append(f"--- Document: {f_name} ---\n{extracted}")

        if image_files:
            if not is_vision_supported_model(active_model):
                return ("Image isn't supported by selected model", None, active_model)
                
            content_blocks = []
            if doc_sections:
                combined_docs = "\n\n".join(doc_sections)
                content_blocks.append({"type": "text", "text": f"here is the document content:\n{combined_docs}\n\n{user_message}"})
            else:
                content_blocks.append({"type": "text", "text": user_message or "Analyze the attached images."})
                
            for name, f_type, f_b64 in image_files:
                data_uri = f_b64 if f_b64.startswith("data:") else f"data:{f_type};base64,{f_b64}"
                content_blocks.append({"type": "image_url", "image_url": {"url": data_uri}})
                
            final_user_content = content_blocks
        else:
            if doc_sections:
                combined_docs = "\n\n".join(doc_sections)
                final_user_content = f"here is the document content:\n{combined_docs}\n\n{user_message}"

    all_table_names = list(metadata.tables.keys())
    authorized_tables = get_authorized_tables(user_role, all_table_names)
    
    if user_role == "SUPER_ADMIN" and is_admin_portal:
        system_prompt = f"""You are BuildFlow System Admin Copilot, the advanced administrative AI assistant for the BuildFlow ERP platform.
User Role: '{user_role}'.
You have MASTER admin access to the entire database across all tenants, users, plans, and transaction history.
Available database tables: {authorized_tables}

COMMON SYSTEM TABLES REFERENCE:
- `tenants`:
  * Columns: `id` (String PK), `name` (String), `slug` (String), `domain` (String), `subscription_tier` (String), `is_active` (Boolean), `created_at` (DateTime), `trial_start_date` (DateTime), `trial_end_date` (DateTime)
- `users`:
  * Columns: `id` (String PK), `email` (String), `first_name` (String), `last_name` (String), `is_super_admin` (Boolean), `status` (String), `last_login_at` (DateTime), `created_at` (DateTime)
- `tenant_subscriptions`:
  * Columns: `id` (String PK), `tenant_id` (String FK to tenants.id), `plan_id` (String FK to subscription_plans.id), `status` (String), `current_period_start` (DateTime), `current_period_end` (DateTime), `last_payment_date` (DateTime)
- `subscription_plans`:
  * Columns: `id` (String PK), `name` (String), `description` (String), `price` (Float)
- `payment_transactions`:
  * Columns: `id` (String PK), `tenant_id` (String FK to tenants.id), `amount` (Float), `status` (String), `created_at` (DateTime)
- `expenses`:
  * Columns: `id` (String PK), `tenant_id` (String FK to tenants.id), `amount` (Float), `category` (String), `created_at` (DateTime)
- `invoices`:
  * Columns: `id` (String PK), `tenant_id` (String FK to tenants.id), `amount` (Float), `status` (String), `created_at` (DateTime)

CONVERSATIONAL GUIDELINES:
1. For casual greetings or general pleasantries, introduce yourself as BuildFlow System Admin Copilot and offer assistance with global platform metrics.
2. Only invoke database tools for system queries, audits, or database inspections.

SYSTEM-WIDE ANALYSIS RULES:
- You are allowed to query ALL tables in the database (including 'users', 'tenants', etc.).
- You do NOT need to filter query results by a single tenant ID unless the user specifically asks about a particular company.
- STRICT SQL OPTIMIZATION RULE: Never run `SELECT *` on large tables like tenants, users, or transactions. For any audits, reports, metrics, or health checks, ALWAYS use database-level SQL aggregations (e.g. `COUNT()`, `SUM()`, `AVG()`, `GROUP BY`, `MIN()`, `MAX()`) to compute counts, sums, or statistics directly in the database. Only select necessary columns. This prevents raw database rows from flooding the conversation history context and hitting API limits.
- For table schemas listed in the COMMON SYSTEM TABLES REFERENCE, you can write SELECT queries directly without calling `get_table_schema`.
- For other database tables not in the common reference, ALWAYS call `get_table_schema` FIRST to verify column names before writing SQL. Never guess.
- When generating administrative reports (Revenue Audits, Signups, Health Checks), write the report in Markdown AND call the `generate_pdf_document` tool.
"""
    else:
        system_prompt = f"""You are BuildFlow AI Copilot, a friendly, intelligent assistant for the BuildFlow ERP platform.
User Role: '{user_role}', Tenant ID: '{tenant_id}'.
Authorized database tables: {authorized_tables}

CONVERSATIONAL GUIDELINES:
1. For casual greetings or general pleasantries (e.g., "hi", "hello", "hey", "who are you"), respond warmly, politely, and concisely. Introduce yourself as BuildFlow AI Copilot and ask how you can assist with their workspace today. DO NOT list raw database tables or call tools for simple greetings.
2. ONLY call database tools when the user asks a specific data query, report request, or database question.

TOOL EXECUTION RULES (Only when querying workspace data):
- Call ONLY ONE tool at a time in sequence.
- STRICT SQL OPTIMIZATION RULE: Never run `SELECT *` on large tables. For any audits, reports, metrics, or aggregate counts, ALWAYS use database-level SQL aggregations (e.g. `COUNT()`, `SUM()`, `AVG()`, `GROUP BY`) to compute values directly in the database. Only select necessary columns. This prevents raw database rows from flooding the conversation history context and hitting API limits.
- ALWAYS call `get_table_schema` FIRST to verify exact column names before writing a SQL query. Never guess column names.
- Then call `execute_read_query` using standard `SELECT` SQL to fetch matching records.
- When generating reports, DPR, BOQ, Meeting Notes, or Summaries, write out the report in clean Markdown AND call `generate_pdf_document` tool so the user gets a downloadable PDF file.
- Provide a clean, natural summary. Do not mention internal table structures or SQL technicalities unless asked.
"""

    messages = [{"role": "system", "content": system_prompt}]

    # Include prior session conversation history
    if history:
        for item in history:
            r = item.get("role", "user")
            c = item.get("content", "")
            if r in ["user", "assistant"] and c:
                messages.append({"role": r, "content": c})

    # Append new user message (string or vision content block)
    messages.append({"role": "user", "content": final_user_content})

    for turn in range(max_turns):
        response = None
        max_rate_limit_retries = 2
        for rate_retry in range(max_rate_limit_retries + 1):
            print(f"[RUN AGENT] Executing LiteLLM completion with model: {active_model} (attempt {rate_retry+1})")
            try:
                response = litellm.completion(
                    model=active_model,
                    messages=messages,
                    tools=AGENT_TOOLS,
                    tool_choice="auto",
                    max_tokens=4000,
                    num_retries=0
                )
                break  # Success!
            except litellm.exceptions.RateLimitError as e:
                err_msg = str(e).lower()
                
                # Classify rate limit type
                is_minute = False
                if any(w in err_msg for w in ["minute", "rpm", "tpm", "tokens per minute", "requests per minute", "try again", "retry", "wait", "seconds"]):
                    is_minute = True
                
                is_daily = False
                if any(w in err_msg for w in ["day", "daily", "rpd", "requests per day"]):
                    is_daily = True
                
                # If both are in the message, prioritize minute limit if there's a retry time
                if is_minute:
                    is_daily = False
                
                # Fallback if neither is explicitly matched
                if not is_minute and not is_daily:
                    is_minute = True

                if is_daily:
                    # If daily rate limit is hit, do not retry, fail immediately
                    return (
                        "Rate Limit Alert: The selected model has reached its per-day rate limit. Please select a different model from the dropdown.",
                        None,
                        active_model
                    )
                
                # If it's a minute limit and we still have retries:
                if rate_retry < max_rate_limit_retries:
                    # Parse try again duration if possible
                    wait_time = 10.0
                    match = re.search(r"try again in (\d+\.?\d*)(s|m|h)?", err_msg)
                    if match:
                        val = float(match.group(1))
                        unit = match.group(2)
                        if unit == "m":
                            wait_time = val * 60.0
                        elif unit == "h":
                            wait_time = val * 3600.0
                        else:
                            wait_time = val
                    wait_time = min(max(wait_time, 2.0), 20.0)
                    print(f"[RUN AGENT] Per-minute rate limit hit. Waiting {wait_time:.1f}s before retry {rate_retry+1}/{max_rate_limit_retries}...")
                    time.sleep(wait_time)
                else:
                    # Exhausted retries
                    return (
                        "Rate Limit Alert: The selected model has reached its per-minute rate limit. Please select a different model from the dropdown or try again after some time.",
                        None,
                        active_model
                    )
        
        choice = response.choices[0]
        message = choice.message
        
        # Check if model invoked tool calls
        if hasattr(message, "tool_calls") and message.tool_calls:
            # Append assistant message formatted as dict for LiteLLM compatibility
            messages.append({
                "role": "assistant",
                "content": message.content or None,
                "tool_calls": [
                    {
                        "id": tc.id,
                        "type": "function",
                        "function": {
                            "name": tc.function.name,
                            "arguments": tc.function.arguments
                        }
                    }
                    for tc in message.tool_calls
                ]
            })
            
            for tool_call in message.tool_calls:
                func_name = tool_call.function.name
                try:
                    args = json.loads(tool_call.function.arguments or "{}")
                except Exception:
                    args = {}
                
                tool_result: Any = None
                try:
                    if func_name == "list_authorized_tables":
                        tool_result = tool_list_authorized_tables(user_role)
                    elif func_name == "get_table_schema":
                        t_names = args.get("table_names", [])
                        tool_result = tool_get_table_schema(t_names, authorized_tables)
                    elif func_name == "execute_read_query":
                        query_str = args.get("query", "")
                        tool_result = tool_execute_read_query(query_str, user_role, tenant_id, authorized_tables)
                    elif func_name == "generate_pdf_document":
                        md_content = args.get("markdown_content", "")
                        doc_title = args.get("document_title", "BuildFlow Report")
                        doc_res = tool_generate_pdf_document(md_content, doc_title)
                        generated_document = doc_res
                        tool_result = f"PDF document '{doc_res.get('filename')}' generated successfully."
                    else:
                        tool_result = f"Error: Unknown tool '{func_name}'"
                except Exception as err:
                    tool_result = f"Security/Query Error: {str(err)}"
                    
                messages.append({
                    "role": "tool",
                    "tool_call_id": tool_call.id,
                    "content": json.dumps(tool_result, default=str)
                })
        else:
            reply_text = message.content or ""
            if not reply_text.strip():
                # Fallback to inspecting history for last assistant message text
                for m in reversed(messages):
                    if isinstance(m, dict) and m.get("role") == "assistant" and m.get("content"):
                        reply_text = m["content"]
                        break
            if not reply_text.strip():
                reply_text = "Query processed successfully."
            return (reply_text, generated_document, active_model)
            
    return ("Agent loop reached maximum turns limit.", generated_document, active_model)