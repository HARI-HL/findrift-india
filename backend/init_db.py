from db import get_conn

SCHEMA_SQL = '''
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    full_name VARCHAR(120) NOT NULL,
    password_hash TEXT NOT NULL,
    role VARCHAR(20) NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS headlines (
    id SERIAL PRIMARY KEY,
    source VARCHAR(80) NOT NULL,
    title TEXT UNIQUE NOT NULL,
    link TEXT,
    published_at TEXT,
    has_indian_jargon BOOLEAN NOT NULL DEFAULT FALSE,
    gold_label VARCHAR(20) CHECK (gold_label IN ('positive', 'negative', 'neutral')),
    base_label VARCHAR(20) CHECK (base_label IN ('positive', 'negative', 'neutral')),
    base_conf DOUBLE PRECISION CHECK (base_conf >= 0.0 AND base_conf <= 1.0),
    adapted_label VARCHAR(20) CHECK (adapted_label IN ('positive', 'negative', 'neutral')),
    adapted_conf DOUBLE PRECISION CHECK (adapted_conf >= 0.0 AND adapted_conf <= 1.0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS nifty_prices (
    trade_date DATE PRIMARY KEY,
    open_price DOUBLE PRECISION,
    high_price DOUBLE PRECISION,
    low_price DOUBLE PRECISION,
    close_price DOUBLE PRECISION NOT NULL,
    volume BIGINT
);

CREATE TABLE IF NOT EXISTS drift_flags (
    id SERIAL PRIMARY KEY,
    headline_id INTEGER NOT NULL REFERENCES headlines(id) ON DELETE CASCADE,
    flagged_by INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    suggested_label VARCHAR(20) NOT NULL CHECK (suggested_label IN ('positive', 'negative', 'neutral')),
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
'''

with get_conn() as conn:
    with conn.cursor() as cur:
        cur.execute(SCHEMA_SQL)
        cur.execute("SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name;")
        tables = [r["table_name"] for r in cur.fetchall()]
    conn.commit()

print("[OK] Connected to Neon over TLS.")
print("[OK] Active tables:", ", ".join(tables))
