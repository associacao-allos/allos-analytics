from sqlalchemy import Column, Integer, Text, String, ForeignKey
from sqlalchemy.dialects.postgresql import TIMESTAMP
from models.lookup import Base


class Selecao(Base):
    __tablename__ = "selecao"

    pk_selecao = Column(Integer, primary_key=True)
    estagio_mudanca = Column(Integer)
    estrutura = Column(Integer)
    encerramento = Column(Integer)
    acolhimento = Column(Integer)
    seguranca_terapeuta = Column(Integer)
    seguranca_metodo = Column(Integer)
    aprofundar = Column(Integer)
    hipoteses = Column(Integer)
    interpretacao = Column(Integer)
    frase_timing = Column(Integer)
    corpo_setting = Column(Integer)
    insight_potencia = Column(Integer)
    observacao = Column(Text)
    nome = Column(String(255))
    fk_associado_avaliado = Column(Integer, ForeignKey("associados.pk_associado"), nullable=True)
    fk_terapeuta_avaliador = Column(Integer, ForeignKey("terapeutas.pk_terapeuta"))
    created_at = Column(TIMESTAMP(timezone=True))
    updated_at = Column(TIMESTAMP(timezone=True))
