from sqlalchemy import Column, Integer, SmallInteger, Text, ForeignKey
from sqlalchemy.dialects.postgresql import TIMESTAMP
from models.lookup import Base


class Supervisao(Base):
    __tablename__ = "supervisoes"

    pk_supervisao = Column(Integer, primary_key=True)
    clareza = Column(Integer)
    etica = Column(Integer)
    desenvolvimento = Column(Integer)
    indicadores = Column(Integer)
    nota_geral = Column(SmallInteger)
    observacao = Column(Text)
    fk_supervisor_id = Column(Integer, ForeignKey("associados.pk_associado"))
    fk_terapeuta_id = Column(Integer, ForeignKey("terapeutas.pk_terapeuta"))
    created_at = Column(TIMESTAMP(timezone=True))
    updated_at = Column(TIMESTAMP(timezone=True))
