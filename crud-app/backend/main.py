import os
import sys
from pathlib import Path

# Brief wants separate ReST backend but we need the SaaS backend as well
# Add the other backend to import path
django_project = Path(__file__).resolve().parents[1] / "saas"
sys.path.insert(0, str(django_project))
# Use settings from Django for tokens
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")

from django.core import signing
import django
# Load Django before everything else
django.setup()
from django.contrib.auth import get_user_model
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
bearer_scheme = HTTPBearer(auto_error=False)

from fastapi import FastAPI, Depends, HTTPException
from sqlalchemy.orm import Session
import models, schemas
from database import SessionLocal, engine
from fastapi.middleware.cors import CORSMiddleware



# If there are any tables missing we will use SQLAlchemy to create them.
# There will not be a database in the repository therefore YOU will need this
# Unless you have the database (which I might put in the submission)
# Or you're implementing your own database
models.Base.metadata.create_all(bind=engine)
# Older databases may already have items but not the ownership column added for multi-user access.
# Doesn't update existing things though which is bad for CI/CD
with engine.begin() as connection:
    columns = {
        row[1]
        for row in connection.exec_driver_sql("PRAGMA table_info(items)").fetchall()
    }
    if "owner_id" not in columns:
        connection.exec_driver_sql("ALTER TABLE items ADD COLUMN owner_id INTEGER")
# owner_id stuff was added later so we have to add it
# Also means that all the accounts can't actually see everything
# Not how the application is supposed to work and also huge security concerns

app = FastAPI()

# Origin list
origins = [
    "http://localhost:3000", #React
    "http://localhost:8000", #Django
    "http://localhost:8001", #FastAPI
]

# FastAPI backend is on a different port therefore we need CORS to let the frontend talk to the ReST backend
# Also have credentials for cookie-based calls
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins, # Used to be ["*"] but this no longer works because it disallows credentials
    allow_credentials=True,
    allow_methods=["*"],  # Allow all HTTP methods
    allow_headers=["*"],  # Allow all headers
)

# Create a SQLAlchemy session each request and close it once it's done
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

def get_current_account(credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme)):
    if credentials is None or credentials.scheme.lower() != "bearer":
        raise HTTPException(status_code=401, detail="Authentication required")

    try:
        # Django signs payload here
        # Means we can use it's signing system even though this is the ReST backend for showcasing products
        # 900 measured in seconds so 15 minutes
        claims = signing.loads(credentials.credentials, salt="crud-app.fastapi-products", max_age=900)
        user_id = int(claims["user_id"])
    except (signing.BadSignature, KeyError, TypeError, ValueError): # If token is invalid or is wrong type we return a 401 response
        raise HTTPException(status_code=401, detail="Invalid or expired API token")

    # Get the ID tag and the (subscription) level based on user_ud
    # Do this in case someone changes their subscription so the change is instant and they dont have to wait
    user = get_user_model().objects.filter(pk=user_id).only("id", "level").first()
    if user is None:
        raise HTTPException(status_code=401, detail="Account no longer exists")
    level = user.level
    if level not in {1, 2, 3, 4}: # if they don't have a valid level return a 403
        # DEVNOTE : If I work on this after the assignment add a 5th level for administrators since there's no way to administrate the website
        raise HTTPException(status_code=403, detail="Account has no valid subscription level")
    return {"user_id": user_id, "level": level}

LEVEL_PRODUCT_LIMITS = {1: 5, 2: 10, 3: 20, 4: 30}
# Dictionary for number of products allowed to store based on subscription level
# As per documentation - Level : plan : no. of producs
# Level 1 : Free plan : 5 products
# Level 2 : Basic plan : 10 products
# Level 3 : Intermediate plan : 20 products
# Level 4 : Premium plan : 30 products
# Level 5 : Administrator : Theoretically no products? (this level doesn't exist)

# POST method for items. CRUD tutorial I worked with had items instead of products and I decided to keep it that way.
@app.post("/items/", response_model=schemas.Item)
def create_item(item: schemas.ItemCreate, db: Session = Depends(get_db), account: dict = Depends(get_current_account)):
    #                                                   ^ db session here

    # capping product amount based on level so the subscription actually means something
    cap = LEVEL_PRODUCT_LIMITS[account["level"]]
    count = db.query(models.Item).filter(
        models.Item.owner_id == account["user_id"]
    ).count()

    if count >= cap:
        raise HTTPException(status_code=403, detail=f"Your plan allows up to {cap} products.")

    # Assign ownership based on the token / user_id so ownership can't be decided by frontend
    db_item = models.Item(**item.dict(), owner_id=account["user_id"])
    db.add(db_item) # Adds to the session
    db.commit() # adds to the database itself
    db.refresh(db_item)
    return db_item # return the product for the user to see


@app.get("/items/", response_model=list[schemas.Item])
def read_items(skip: int = 0, limit: int = 100, db: Session = Depends(get_db),account: dict = Depends(get_current_account)):
    # Limit is max amount of items it can read. Theoretically you could set it to 31 or something but eh

    # Restrict the list by owner so that different businesses / users can't see other products that aren't theirs
    return (
        db.query(models.Item)
        .filter(models.Item.owner_id == account["user_id"])
        .offset(skip)
        .limit(limit)
        .all()
    )

# READ - Get a single item by ID
@app.get("/items/{item_id}", response_model=schemas.Item)
def read_item(item_id: int, db: Session = Depends(get_db), account: dict = Depends(get_current_account)):
    # Match item_id and owner_id
    item = db.query(models.Item).filter(models.Item.id == item_id, models.Item.owner_id == account["user_id"]).first()
    if item is None:
        raise HTTPException(status_code=404, detail="Item not found")
    return item

@app.put("/items/{item_id}", response_model=schemas.Item)
def update_item(item_id: int, item: schemas.ItemCreate, db: Session = Depends(get_db), account: dict = Depends(get_current_account)):

    # Use the same ownership check for edits as reads
    db_item = db.query(models.Item).filter(models.Item.id == item_id, models.Item.owner_id == account["user_id"]).first()

    if db_item is None:
        raise HTTPException(status_code=404, detail="Item not found")

    for field, value in item.dict().items():
        setattr(db_item, field, value)

    db.commit()
    db.refresh(db_item)
    return db_item


@app.delete("/items/{item_id}")
def delete_item(item_id: int, db: Session = Depends(get_db), account: dict = Depends(get_current_account)):
    # Same ownsership check, again
    item = db.query(models.Item).filter(models.Item.id == item_id,models.Item.owner_id == account["user_id"]).first()

    if item is None:
        raise HTTPException(status_code=404, detail="Item not found")

    db.delete(item)
    db.commit()
    return {"message": "Item deleted successfully"}