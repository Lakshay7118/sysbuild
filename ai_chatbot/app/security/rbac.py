import re
from typing import List, Set

# Mapping of User Roles to Authorized Database Table Names
ROLE_PERMISSIONS = {
    "SUPER_ADMIN": None,  # None means all tables allowed
    "COMPANY_ADMIN": {
        "projects", "project_tasks", "project_milestones", "project_members",
        "boq_items", "documents", "site_logs", "inspections", "inventory_items",
        "issue_tickets", "employees", "departments", "designations", "attendances",
        "leave_requests", "payrolls", "payroll_settings", "invoices", "invoice_payments",
        "expenses", "contracts", "purchase_orders", "purchase_requests", "vendors",
        "vendor_bills", "accounts", "corporate_assets", "crm_customers", "crm_leads",
        "crm_opportunities", "crm_contacts", "warehouses", "fleet_vehicles", "fuel_logs",
        "work_orders", "quotations", "sales_orders", "resource_allocations"
    },
    "PROJECT_MANAGER": {
        "projects", "project_tasks", "project_milestones", "project_members",
        "boq_items", "documents", "site_logs", "inspections", "inventory_items",
        "issue_tickets", "warehouses", "warehouse_bins", "warehouse_transfers",
        "resource_allocations", "work_orders"
    },
    "SITE_ENGINEER": {
        "projects", "project_tasks", "project_milestones", "project_members",
        "boq_items", "documents", "site_logs", "inspections", "inventory_items",
        "issue_tickets", "work_orders"
    },
    "HR_MANAGER": {
        "employees", "departments", "designations", "attendances",
        "leave_requests", "payroll_settings", "payrolls", "hr_bank_accounts",
        "hr_bank_transactions", "hr_loans"
    },
    "FINANCE_USER": {
        "invoices", "invoice_payments", "expenses", "accounts", "contracts",
        "purchase_orders", "vendor_bills", "vendors", "payment_logs", "taxes"
    },
    "STAFF": {
        "projects", "project_tasks", "documents", "attendances", "leave_requests"
    }
}

FORBIDDEN_SQL_PATTERNS = [
    r"\bINSERT\b", r"\bUPDATE\b", r"\bDELETE\b", r"\bDROP\b",
    r"\bALTER\b", r"\bTRUNCATE\b", r"\bCREATE\b", r"\bGRANT\b",
    r"\bREVOKE\b", r"\bEXECUTE\b", r"\bCOPY\b"
]

def get_authorized_tables(user_role: str, all_table_names: List[str]) -> List[str]:
    """
    Returns the list of table names authorized for a given user role.
    """
    role_upper = (user_role or "COMPANY_ADMIN").upper()
    allowed_set = ROLE_PERMISSIONS.get(role_upper)
    
    if allowed_set is None:
        # SUPER_ADMIN gets access to all tables
        return sorted(all_table_names)
    
    # Filter available DB tables by authorized role set
    return sorted([table for table in all_table_names if table.lower() in allowed_set])

def validate_read_only_sql(sql_query: str) -> bool:
    """
    Validates that a SQL query is strictly a SELECT read-only query.
    Returns True if safe, raises ValueError if forbidden pattern is detected.
    """
    clean_query = sql_query.strip()
    
    # Must start with SELECT or WITH
    if not (clean_query.upper().startswith("SELECT") or clean_query.upper().startswith("WITH")):
        raise ValueError("Security Alert: Only SELECT queries are permitted.")
    
    # Check for forbidden mutation keywords
    for pattern in FORBIDDEN_SQL_PATTERNS:
        if re.search(pattern, clean_query, re.IGNORECASE):
            raise ValueError(f"Security Alert: Forbidden modification operation detected in query.")
            
    return True
