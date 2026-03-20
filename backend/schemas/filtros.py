from pydantic import BaseModel


class FiltroItem(BaseModel):
    id: int
    nome: str


class FiltrosResponse(BaseModel):
    nucleos: list[FiltroItem]
    abordagens: list[FiltroItem]
    decanos: list[FiltroItem]
    clinicas: list[FiltroItem]
    modalidades: list[FiltroItem]
