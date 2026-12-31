
from logging.config import fileConfig

from sqlalchemy import engine_from_config, pool
from alembic import context

from app.db.database import Base
from app.core.config import Settings
import app.models.models as models


config = context.config

if config.config_file_name is not None:
    fileConfig(config.config_file_name)


# Tell Alembic which tables to compare
target_metadata = Base.metadata


def run_migrations_offline():
    context.configure(
        url=Settings().DATABASE_URL,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
        compare_type=True
    )

    with context.begin_transaction():
        context.run_migrations()


def run_migrations_online():
    configuration = config.get_section(
        config.config_ini_section
    )

    configuration["sqlalchemy.url"] = Settings().DATABASE_URL

    connectable = engine_from_config(
        configuration,
        prefix="sqlalchemy.",
        poolclass=pool.NullPool
    )

    with connectable.connect() as connection:
        context.configure(
            connection=connection,
            target_metadata=target_metadata,
            compare_type=True
        )

        with context.begin_transaction():
            context.run_migrations()

    connectable.dispose()


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
