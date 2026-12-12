from alembic import op
revision = '001'
down_revision = None

def upgrade():
    op.execute("CREATE TABLE profiles (owner TEXT PRIMARY KEY, version INTEGER NOT NULL, prefs TEXT NOT NULL)")
    op.execute("CREATE TABLE jobs (owner TEXT NOT NULL, id TEXT NOT NULL, body TEXT NOT NULL, PRIMARY KEY(owner,id))")
    op.execute("CREATE TABLE ledger (owner TEXT NOT NULL, version INTEGER NOT NULL, job TEXT NOT NULL, delta INTEGER NOT NULL, recorded TEXT NOT NULL, PRIMARY KEY(owner, version, job))")
    op.execute("CREATE TABLE requests (owner TEXT NOT NULL, token TEXT NOT NULL, digest TEXT NOT NULL, PRIMARY KEY(owner,token))")

def downgrade():
    raise RuntimeError("Restore an exported backup instead of dropping application data")
