from sqlalchemy import Column, Integer, Boolean, Text, String, Date, Time, Numeric, ForeignKey
from sqlalchemy.dialects.postgresql import TIMESTAMP
from models.lookup import Base


class Paciente(Base):
    __tablename__ = "pacientes"

    pk_paciente = Column(Integer, primary_key=True)
    nome = Column(String(255))
    email = Column(String(254))
    telefone = Column(String(20))
    contato_apoio = Column(String(20))
    dat_nascimento = Column(Date)
    vlr_sessao = Column(Numeric)
    is_active = Column(Boolean)
    observacao = Column(Text)
    status_atendimento = Column(String(20))
    origem_paciente = Column(String(20))
    tipo_pagamento = Column(String(10))
    dia_semana_padrao = Column(Integer, nullable=True)
    hora_padrao = Column(Time, nullable=True)
    cpf = Column(String(14))
    endereco = Column(String(100))
    bairro = Column(String(100))
    cep = Column(String(10))
    cidade = Column(String(100))
    complemento = Column(String(100))
    numero = Column(String(10))
    uf = Column(String(2))
    fk_terapeuta = Column(Integer, ForeignKey("terapeutas.pk_terapeuta"))
    fk_captacao = Column(Integer, ForeignKey("captacoes.pk_captacao"))
    fk_clinica = Column(Integer, ForeignKey("clinicas.pk_clinica"))
    fk_modalidade = Column(Integer, ForeignKey("modalidades.pk_modalidade"))
    created_at = Column(TIMESTAMP(timezone=True))
    updated_at = Column(TIMESTAMP(timezone=True))
