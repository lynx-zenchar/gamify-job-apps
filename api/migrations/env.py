from alembic import context
with context.config.attributes["engine"].begin() as conn:
    context.configure(connection=conn)
    with context.begin_transaction():
        context.run_migrations()
