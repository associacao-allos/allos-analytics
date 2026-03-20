from sqlalchemy import Column, Integer, Boolean, Text, String, Date, ForeignKey
from sqlalchemy.dialects.postgresql import TIMESTAMP
from models.lookup import Base


class Avaliacao(Base):
    __tablename__ = "avaliação"

    pk_avaliacao = Column(Integer, primary_key=True)
    individual = Column(Integer, nullable=True)
    interpessoal = Column(Integer, nullable=True)
    social = Column(Integer, nullable=True)
    geral = Column(Integer, nullable=True)
    qualidade_geral = Column(Integer, nullable=True)
    continuar_terapeuta = Column(Boolean)
    continuar_allos = Column(Boolean)
    momento = Column(String(100))
    dat_avaliacao = Column(Date)
    status = Column(String(20))
    observacao = Column(Text)
    fk_paciente = Column(Integer, ForeignKey("pacientes.pk_paciente"))
    fk_terapeuta = Column(Integer, ForeignKey("terapeutas.pk_terapeuta"))
    fk_consulta_id = Column(Integer, ForeignKey("consultas.pk_consulta"), nullable=True)
    fk_altadesistencia_id = Column(Integer, ForeignKey("altadesistencia.pk_alta_desistencia"), nullable=True)
    created_at = Column(TIMESTAMP(timezone=True))
    updated_at = Column(TIMESTAMP(timezone=True))
