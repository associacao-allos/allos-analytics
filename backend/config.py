from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    DATABASE_URL: str = (
        "postgresql+asyncpg://hamiton_owner:npg_9d7LbBCKmPki"
        "@ep-soft-bread-a5rn2ris-pooler.us-east-2.aws.neon.tech"
        "/hamiton?ssl=require"
    )
    JWT_SECRET: str = "allos-analytics-secret-key-change-in-production"
    CORS_ORIGINS: list[str] = ["http://localhost:5173"]

    class Config:
        env_file = ".env"


settings = Settings()
