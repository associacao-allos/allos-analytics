from sqlalchemy import Column, Integer, Boolean, Text, String, ForeignKey
from sqlalchemy.dialects.postgresql import TIMESTAMP
from sqlalchemy.orm import relationship
from models.lookup import Base


class Terapeuta(Base):
    __tablename__ = "terapeutas"

    pk_terapeuta = Column(Integer, primary_key=True)
    is_active = Column(Boolean)
    pacientes_max = Column(Integer, nullable=True)
    observacao = Column(Text)
    link_agenda = Column(String(255))
    fk_abordagem = Column(Integer, ForeignKey("abordagens.pk_abordagem"))
    fk_associado = Column(Integer, ForeignKey("associados.pk_associado"))
    fk_clinica = Column(Integer, ForeignKey("clinicas.pk_clinica"))
    fk_decano = Column(Integer, ForeignKey("associados.pk_associado"))
    fk_modalidade = Column(Integer, ForeignKey("modalidades.pk_modalidade"))
    fk_nucleo = Column(Integer, ForeignKey("nucleos.pk_nucleo"))
    created_at = Column(TIMESTAMP(timezone=True))
    updated_at = Column(TIMESTAMP(timezone=True))

    associado = relationship("Associado", foreign_keys=[fk_associado])
    decano = relationship("Associado", foreign_keys=[fk_decano])
    abordagem = relationship("Abordagem")
    nucleo = relationship("Nucleo")
    clinica = relationship("Clinica")
    modalidade = relationship("Modalidade")
