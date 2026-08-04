import re
from typing import List, Dict, Any
from sqlalchemy import text
from app.db.engine import engine, metadata
from app.security.rbac import get_authorized_tables, validate_read_only_sql
from app.utils.pdf_generator import convert_markdown_to_pdf_base64

def tool_list_authorized_tables(user_role: str) -> List[str]:
    """
    Tool handler to list all database tables accessible to the user's role.
    """
    all_table_names = list(metadata.tables.keys())
    return get_authorized_tables(user_role, all_table_names)

def tool_get_table_schema(table_names: List[str], authorized_tables: List[str]) -> Dict[str, Any]:
    """
    Tool handler to inspect schema (column names, types, primary & foreign keys) of authorized tables.
    """
    schema_info = {}
    auth_set = set(authorized_tables)
    
    for table_name in table_names:
        if table_name not in auth_set and table_name not in metadata.tables:
            schema_info[table_name] = "Access Denied: Table not authorized for your role."
            continue
            
        table_obj = metadata.tables.get(table_name)
        if table_obj is None:
            schema_info[table_name] = "Table does not exist."
            continue
            
        columns = []
        for col in table_obj.columns:
            columns.append({
                "name": col.name,
                "type": str(col.type),
                "primary_key": col.primary_key,
                "nullable": col.nullable
            })
            
        foreign_keys = []
        for fk in table_obj.foreign_keys:
            foreign_keys.append({
                "column": fk.parent.name,
                "target": f"{fk.column.table.name}.{fk.column.name}"
            })
            
        schema_info[table_name] = {
            "columns": columns,
            "foreign_keys": foreign_keys
        }
        
    return schema_info

def _inject_tenant_id(query: str, tenant_id: str) -> str:
    """
    Safely injects tenant_id filter condition before ORDER BY, GROUP BY, or LIMIT clauses.
    """
    tenant_cond = f"tenant_id = '{tenant_id}'"
    query_upper = query.upper()
    
    # Find position of clause keywords
    clause_keywords = ["GROUP BY", "ORDER BY", "LIMIT"]
    insert_pos = len(query)
    
    for kw in clause_keywords:
        pos = query_upper.find(kw)
        if pos != -1 and pos < insert_pos:
            insert_pos = pos
            
    base_part = query[:insert_pos].strip()
    rest_part = query[insert_pos:].strip()
    
    if "WHERE" in base_part.upper():
        base_part += f" AND {tenant_cond}"
    else:
        base_part += f" WHERE {tenant_cond}"
        
    if rest_part:
        return f"{base_part} {rest_part}"
    return base_part

def tool_execute_read_query(
    query: str, 
    user_role: str, 
    tenant_id: str, 
    authorized_tables: List[str]
) -> List[Dict[str, Any]]:
    """
    Tool handler to safely execute a read-only SELECT SQL query.
    Enforces read-only safety, table authorization (RBAC), and tenant isolation.
    """
    # 1. Validate read-only SELECT query
    validate_read_only_sql(query)
    
    # 2. RBAC Table Verification using word boundaries
    query_lower = query.lower()
    auth_set = set(t.lower() for t in authorized_tables)
    
    for table_name in metadata.tables.keys():
        pattern = rf"\b{re.escape(table_name.lower())}\b"
        if re.search(pattern, query_lower) and table_name.lower() not in auth_set:
            raise PermissionError(f"Access Denied: Your role '{user_role}' is not authorized to query table '{table_name}'.")

    # 3. Tenant Isolation Assertion
    if user_role.upper() != "SUPER_ADMIN" and tenant_id:
        if "tenant_id" not in query_lower and "tenants" not in query_lower:
            query = _inject_tenant_id(query, tenant_id)

    # Limit maximum rows returned for safety
    if "limit" not in query.lower():
        query = query + " LIMIT 50"

    # 4. Execute query using SQLAlchemy engine
    with engine.connect() as conn:
        result = conn.execute(text(query))
        keys = result.keys()
        rows = [dict(zip(keys, row)) for row in result.fetchall()]
        
    return rows

def tool_generate_pdf_document(markdown_content: str, document_title: str = "BuildFlow Report") -> Dict[str, str]:
    """
    Tool handler to convert Markdown text into a downloadable PDF document payload.
    """
    return convert_markdown_to_pdf_base64(markdown_content, document_title)
