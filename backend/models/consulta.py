from sqlalchemy import Column, Integer, Boolean, Text, Date, ForeignKey
from sqlalchemy.dialects.postgresql import TIMESTAMP
from models.lookup import Base


class Consulta(Base):
    __tablename__ = "consultas"

    pk_consulta = Column(Integer, primary_key=True)
    dat_consulta = Column(Date)
    is_realizado = Column(Boolean, nullable=True)
    is_primeira_consulta = Column(Boolean, nullable=True)
    is_cont = Column(Boolean)
    observacao = Column(Text)
    fk_paciente = Column(Integer, ForeignKey("pacientes.pk_paciente"))
    fk_terapeuta = Column(Integer, ForeignKey("terapeutas.pk_terapeuta"))
    created_at = Column(TIMESTAMP(timezone=True))
    updated_at = Column(TIMESTAMP(timezone=True))
