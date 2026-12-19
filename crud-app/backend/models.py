from sqlalchemy import Column, Integer, String, Float
from database import Base


class Item(Base):
    # tablename matches the existing the db schema and startup migration check
    __tablename__ = "items"

    # The database assigns each product an id
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, index=True)
    description = Column(String, index=True)
    price = Column(Float)
    # We have owner_id as nullable because it was added later which means we have to account for older accounts / db entries
    # Will need to keep this and add more things like this for CI/CD
    owner_id = Column(Integer, nullable=True, index=True)
