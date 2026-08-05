import os
from sqlalchemy import create_engine, MetaData
from dotenv import load_dotenv

load_dotenv()

# Default to local PostgreSQL database URL
DATABASE_URL = os.getenv(
    "DATABASE_URL",
    "postgresql://postgres.bqjtebcbpoqgmnrzgtef:%40%2f%26Lalit22%2f44A%402244@aws-1-ap-south-1.pooler.supabase.com:6543/postgres?pgbouncer=true"
)

# Strip Prisma schema query param if present for standard SQLAlchemy connection
db_url_clean = DATABASE_URL.split("?")[0]

engine = create_engine(
    db_url_clean,
    pool_pre_ping=True,
    pool_size=10,
    max_overflow=20
)

# Global metadata object for table reflection
metadata = MetaData()

def reflect_tables():
    """
    Reflects all database tables dynamically from PostgreSQL live database.
    """
    metadata.reflect(bind=engine)
    return metadata.tables

# Perform initial reflection
tables = reflect_tables()
