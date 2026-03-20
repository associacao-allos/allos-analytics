from sqlalchemy import Column, Integer, Text, String, Date, ForeignKey
from sqlalchemy.dialects.postgresql import TIMESTAMP
from models.lookup import Base


class AltaDesistencia(Base):
    __tablename__ = "altadesistencia"

    pk_alta_desistencia = Column(Integer, primary_key=True)
    dat_sessao = Column(Date)
    cancelador = Column(String(50))
    motivo_cancel = Column(Text)
    momento = Column(String(255))
    alta_desistencia = Column(String(50))
    fk_paciente = Column(Integer, ForeignKey("pacientes.pk_paciente"))
    fk_terapeuta = Column(Integer, ForeignKey("terapeutas.pk_terapeuta"))
    created_at = Column(TIMESTAMP(timezone=True))
    updated_at = Column(TIMESTAMP(timezone=True))
