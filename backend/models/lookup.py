from sqlalchemy import Column, Integer, String, Boolean
from sqlalchemy.orm import DeclarativeBase


class Base(DeclarativeBase):
    pass


class Abordagem(Base):
    __tablename__ = "abordagens"

    pk_abordagem = Column(Integer, primary_key=True)
    abordagem = Column(String(255))


class Nucleo(Base):
    __tablename__ = "nucleos"

    pk_nucleo = Column(Integer, primary_key=True)
    nucleo = Column(String(30))


class Clinica(Base):
    __tablename__ = "clinicas"

    pk_clinica = Column(Integer, primary_key=True)
    clinica = Column(String(10))


class Modalidade(Base):
    __tablename__ = "modalidades"

    pk_modalidade = Column(Integer, primary_key=True)
    modalidade = Column(String(10))


class Captacao(Base):
    __tablename__ = "captacoes"

    pk_captacao = Column(Integer, primary_key=True)
    nome = Column(String(255))
    is_active = Column(Boolean)
