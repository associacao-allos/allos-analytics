from sqlalchemy import Column, Integer, Text, String, Date, Numeric, ForeignKey
from sqlalchemy.dialects.postgresql import TIMESTAMP
from models.lookup import Base


class Pagamento(Base):
    __tablename__ = "pagamento"

    pk_pagamento = Column(Integer, primary_key=True)
    vlr_pago = Column(Numeric, nullable=True)
    dat_pagamento = Column(Date)
    nome = Column(String(255))
    id_nfs = Column(String(255))
    motivo_erro_nfs = Column(Text)
    status_nfs = Column(String(20))
    observacao = Column(Text)
    fk_paciente_id = Column(Integer, ForeignKey("pacientes.pk_paciente"))
    fk_terapeuta_id = Column(Integer, ForeignKey("terapeutas.pk_terapeuta"))
    created_at = Column(TIMESTAMP(timezone=True))
    updated_at = Column(TIMESTAMP(timezone=True))
