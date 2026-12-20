from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
import os

# for CRUD we need a database and tutorial used SQLite
SQLALCHEMY_DATABASE_URL = os.environ.get("PRODUCT_DATABASE_URL", "sqlite:///./products.sqlite3")
# put the URL as a variable instead of just in the engine declaration because I've changed the database a lot
# IMPORTANT FOR READER : Set your own database path here ^^^ when you use this

# create an engine for SQLAlchemy and remove SQLite's thread restriction
# (SQLite restricts connection to the thread that created it)
engine = create_engine(SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False})

# Testing message to confirm db path
print("DATABASE LOCATION:", os.path.abspath(engine.url.database))
# Theoretically not essential but might help you with your own db implementation in case you set the path wrong
# Absolute path because it's easy to get lost in all the directories in this project

# Routes request a session through get_db and close it after each request
# DO NOT AUTOCOMMIT OR AUTOFLSH we want strict control of what goes in
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# models.py inherits this base so SQLAlchemy can create table
Base = declarative_base()