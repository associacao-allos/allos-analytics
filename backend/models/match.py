from sqlalchemy import Column, Integer, String, Date, ForeignKey
from sqlalchemy.dialects.postgresql import TIMESTAMP
from models.lookup import Base


class Match(Base):
    __tablename__ = "match"

    pk_match = Column(Integer, primary_key=True)
    dat_consulta = Column(Date)
    tipo = Column(String)
    fk_paciente = Column(Integer, ForeignKey("pacientes.pk_paciente"))
    fk_terapeuta = Column(Integer, ForeignKey("terapeutas.pk_terapeuta"))
    created_at = Column(TIMESTAMP(timezone=True))
    updated_at = Column(TIMESTAMP(timezone=True))
