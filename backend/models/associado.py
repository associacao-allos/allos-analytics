from sqlalchemy import Column, Integer, String, Boolean, Date, Text
from sqlalchemy.dialects.postgresql import TIMESTAMP
from models.lookup import Base


class Associado(Base):
    __tablename__ = "associados"

    pk_associado = Column(Integer, primary_key=True)
    nome = Column(String(255))
    email = Column(String(254))
    faculdade = Column(String(255))
    telefone = Column(String(20))
    contato_apoio = Column(String(20))
    dat_nascimento = Column(Date)
    sexo = Column(String(1))
    cpf = Column(String(14))
    endereco = Column(String(100))
    is_active = Column(Boolean)
    observacao = Column(Text)
    usuario_id = Column(Integer)
    created_at = Column(TIMESTAMP(timezone=True))
    updated_at = Column(TIMESTAMP(timezone=True))
