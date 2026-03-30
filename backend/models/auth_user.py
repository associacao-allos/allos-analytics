from sqlalchemy import Column, Integer, String, Boolean
from sqlalchemy.dialects.postgresql import TIMESTAMP
from models.lookup import Base


class AuthUser(Base):
    __tablename__ = "auth_user"

    id = Column(Integer, primary_key=True)
    password = Column(String(128))
    username = Column(String(150))
    email = Column(String(254))
    is_active = Column(Boolean)
    is_staff = Column(Boolean)
    is_superuser = Column(Boolean)
    first_name = Column(String(150))
    last_name = Column(String(150))
    last_login = Column(TIMESTAMP(timezone=True))
    date_joined = Column(TIMESTAMP(timezone=True))
