import os
import re
from flask import Flask, request, jsonify, g
from flask_cors import CORS
from dotenv import load_dotenv
from psycopg.errors import UniqueViolation
from google.oauth2 import id_token
from google.auth.transport import requests as google_requests

from db import get_conn
from auth import (
    hash_password,
    verify_password,
    create_access_token,
    require_auth,
    require_admin,
)

load_dotenv(os.path.join(os.path.dirname(__file__), ".env"))

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 1 * 1024 * 1024  # 1 MB max request body

GOOGLE_CLIENT_ID = os.getenv("GOOGLE_CLIENT_ID", "").strip()
ADMIN_EMAIL = os.getenv("ADMIN_EMAIL", "").strip().lower()

allowed_origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]
prod_origin = os.getenv("FRONTEND_ORIGIN", "").strip()
if prod_origin:
    allowed_origins.append(prod_origin)

CORS(app, origins=allowed_origins, supports_credentials=False)

EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
VALID_LABELS = {"positive", "negative", "neutral"}


def resolve_role(email: str) -> str:
    return "admin" if (ADMIN_EMAIL and email.lower() == ADMIN_EMAIL) else "user"


@app.after_request
def add_security_headers(response):
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["Content-Security-Policy"] = "default-src 'none'"
    return response


# ---------------- HEALTH ----------------
@app.get("/api/health")
def health():
    with get_conn() as conn:
        with conn.cursor() as cur:
            cur.execute("SELECT 1 AS ok;")
            cur.fetchone()
    return jsonify({"status": "ok", "service": "findrift-india-api"})


# ---------------- AUTH ----------------
@app.post("/api/auth/register")
def register():
    data = request.get_json(silent=True) or {}
    email = str(data.get("email", "")).strip().lower()
    full_name = str(data.get("full_name", "")).strip()
    password = str(data.get("password", ""))

    if not EMAIL_RE.match(email):
        return jsonify({"error": "Invalid email address"}), 400
    if len(full_name) < 2 or len(full_name) > 120:
        return jsonify({"error": "Full name must be 2-120 characters"}), 400
    if len(password) < 8:
        return jsonify({"error": "Password must be at least 8 characters"}), 400

    pw_hash = hash_password(password)
    role = resolve_role(email)
    try:
        with get_conn() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    '''
                    INSERT INTO users (email, full_name, password_hash, role)
                    VALUES (%s, %s, %s, %s)
                    RETURNING id, email, full_name, role, created_at;
                    ''',
                    (email, full_name, pw_hash, role),
                )
                user = cur.fetchone()
            conn.commit()
    except UniqueViolation:
        return jsonify({"error": "Email is already registered"}), 409

    token = create_access_token(user["id"], user["role"])
    return jsonify({"token": token, "user": user}), 201


@app.post("/api/auth/login")
def login():
    data = request.get_json(silent=True) or {}
    email = str(data.get("email", "")).strip().lower()
    password = str(data.get("password", ""))

    with get_conn() as conn:
        with conn.cursor() as cur:
            cur.execute(
                "SELECT id, email, full_name, password_hash, role FROM users WHERE email = %s;",
                (email,),
            )
            user = cur.fetchone()

    if (
        not user
        or user["password_hash"] == "google_oauth_only"
        or not verify_password(user["password_hash"], password)
    ):
        return jsonify({"error": "Invalid email or password"}), 401

    token = create_access_token(user["id"], user["role"])
    return jsonify({
        "token": token,
        "user": {
            "id": user["id"],
            "email": user["email"],
            "full_name": user["full_name"],
            "role": user["role"],
        },
    })


@app.post("/api/auth/google")
def google_login():
    if not GOOGLE_CLIENT_ID:
        return jsonify({"error": "Google OAuth is not configured on the server yet"}), 503

    data = request.get_json(silent=True) or {}
    credential = str(data.get("credential", "")).strip()
    if not credential:
        return jsonify({"error": "Missing Google credential token"}), 400

    try:
        idinfo = id_token.verify_oauth2_token(
            credential,
            google_requests.Request(),
            GOOGLE_CLIENT_ID,
        )
    except ValueError:
        return jsonify({"error": "Invalid or expired Google token"}), 401

    if not idinfo.get("email_verified"):
        return jsonify({"error": "Google email is not verified"}), 403

    email = idinfo["email"].strip().lower()
    full_name = str(idinfo.get("name", email.split("@")[0])).strip()[:120]
    role = resolve_role(email)

    with get_conn() as conn:
        with conn.cursor() as cur:
            cur.execute(
                '''
                INSERT INTO users (email, full_name, password_hash, role)
                VALUES (%s, %s, 'google_oauth_only', %s)
                ON CONFLICT (email) DO UPDATE SET
                    full_name = EXCLUDED.full_name,
                    role = CASE WHEN EXCLUDED.email = %s THEN 'admin' ELSE users.role END
                RETURNING id, email, full_name, role;
                ''',
                (email, full_name, role, ADMIN_EMAIL),
            )
            user = cur.fetchone()
        conn.commit()

    token = create_access_token(user["id"], user["role"])
    return jsonify({"token": token, "user": user})


@app.get("/api/auth/me")
@require_auth
def me():
    with get_conn() as conn:
        with conn.cursor() as cur:
            cur.execute(
                "SELECT id, email, full_name, role, created_at FROM users WHERE id = %s;",
                (g.current_user["id"],),
            )
            user = cur.fetchone()
    if not user:
        return jsonify({"error": "User not found"}), 404
    return jsonify({"user": user})


# ---------------- DASHBOARD DATA ----------------
@app.get("/api/overview")
def overview():
    with get_conn() as conn:
        with conn.cursor() as cur:
            cur.execute(
                '''
                SELECT
                    COUNT(*) AS total_headlines,
                    COUNT(*) FILTER (WHERE has_indian_jargon AND gold_label IS NOT NULL) AS jargon_headlines,
                    COUNT(*) FILTER (WHERE gold_label IS NOT NULL) AS audited_headlines,
                    COUNT(*) FILTER (WHERE gold_label IS NOT NULL AND base_label = gold_label) AS base_correct,
                    COUNT(*) FILTER (WHERE adapted_label IS NOT NULL) AS adapted_scored,
                    COUNT(*) FILTER (WHERE gold_label IS NOT NULL AND adapted_label = gold_label) AS adapted_correct,
                    COUNT(*) FILTER (WHERE adapted_label IS NOT NULL AND base_label <> adapted_label) AS model_disagreements
                FROM headlines;
                '''
            )
            stats = cur.fetchone()
            cur.execute("SELECT COUNT(*) AS trading_days FROM nifty_prices;")
            nifty_stats = cur.fetchone()

    audited = stats["audited_headlines"] or 0
    base_acc = round(stats["base_correct"] / audited, 4) if audited else None
    adapted_acc = (
        round(stats["adapted_correct"] / audited, 4)
        if audited and stats["adapted_scored"] > 0
        else None
    )

    return jsonify({
        "total_headlines": stats["total_headlines"],
        "jargon_headlines": stats["jargon_headlines"],
        "audited_headlines": audited,
        "base_accuracy": base_acc,
        "adapted_accuracy": adapted_acc,
        "model_disagreements": stats["model_disagreements"],
        "nifty_trading_days": nifty_stats["trading_days"],
    })


@app.get("/api/headlines")
def get_headlines():
    jargon_only = request.args.get("jargon", "").lower() == "true"
    disagreements_only = request.args.get("disagreements", "").lower() == "true"
    limit = min(max(int(request.args.get("limit", 100)), 1), 500)

    clauses = []
    params = []
    if jargon_only:
        clauses.append("has_indian_jargon = TRUE")
    if disagreements_only:
        clauses.append("((adapted_label IS NOT NULL AND base_label <> adapted_label) OR (gold_label IS NOT NULL AND base_label <> gold_label))")

    where_sql = f"WHERE {' AND '.join(clauses)}" if clauses else ""
    params.append(limit)

    with get_conn() as conn:
        with conn.cursor() as cur:
            cur.execute(
                f'''
                SELECT id, source, title, link, published_at,
                       has_indian_jargon, gold_label,
                       base_label, base_conf,
                       adapted_label, adapted_conf, created_at
                FROM headlines
                {where_sql}
                ORDER BY id DESC
                LIMIT %s;
                ''',
                params,
            )
            rows = cur.fetchall()

    return jsonify({"count": len(rows), "headlines": rows})


@app.get("/api/nifty")
def get_nifty():
    with get_conn() as conn:
        with conn.cursor() as cur:
            cur.execute(
                '''
                SELECT trade_date::text AS date, open_price, high_price,
                       low_price, close_price, volume
                FROM nifty_prices
                ORDER BY trade_date ASC;
                '''
            )
            rows = cur.fetchall()
    return jsonify({"count": len(rows), "prices": rows})


# ---------------- ADMIN DRIFT AUDIT ----------------

@app.get("/api/market-grounding")
def market_grounding():
    ticker = request.args.get("ticker", "").strip().upper()
    params = []
    where_clause = ""
    if ticker:
        where_clause = "WHERE ht.ticker = %s"
        params.append(ticker)

    sql = f"""
        WITH valid_prices AS (
            SELECT
                ticker,
                trade_date,
                close_price,
                volume,
                LAG(close_price) OVER (PARTITION BY ticker ORDER BY trade_date) AS prev_close
            FROM stock_prices
            WHERE COALESCE(volume, 0) > 0
        )
        SELECT
            h.id,
            h.title,
            h.source,
            h.published_at,
            ht.ticker,
            ht.is_primary,
            vp.trade_date,
            vp.close_price,
            CASE
                WHEN vp.prev_close IS NOT NULL AND vp.prev_close > 0
                THEN ROUND(((vp.close_price - vp.prev_close) / vp.prev_close * 100)::numeric, 2)
                ELSE NULL
            END AS daily_return_pct
        FROM headline_tickers ht
        JOIN headlines h ON h.id = ht.headline_id
        LEFT JOIN LATERAL (
            SELECT trade_date, close_price, prev_close
            FROM valid_prices vp
            WHERE vp.ticker = ht.ticker
            ORDER BY trade_date DESC
            LIMIT 1
        ) vp ON TRUE
        {where_clause}
        ORDER BY h.published_at DESC NULLS LAST, h.id DESC
        LIMIT 50;
    """
    with get_conn() as conn:
        with conn.cursor() as cur:
            cur.execute(sql, params)
            items = cur.fetchall()
    return {"count": len(items), "items": items}

@app.get("/api/admin/flags")
@require_admin
def list_flags():
    with get_conn() as conn:
        with conn.cursor() as cur:
            cur.execute(
                '''
                SELECT f.id, f.headline_id, h.title, h.base_label, h.adapted_label,
                       f.suggested_label, f.notes, u.email AS flagged_by, f.created_at
                FROM drift_flags f
                JOIN headlines h ON h.id = f.headline_id
                JOIN users u ON u.id = f.flagged_by
                ORDER BY f.created_at DESC;
                '''
            )
            rows = cur.fetchall()
    return jsonify({"count": len(rows), "flags": rows})


@app.post("/api/admin/flags")
@require_admin
def create_flag():
    data = request.get_json(silent=True) or {}
    headline_id = data.get("headline_id")
    suggested_label = str(data.get("suggested_label", "")).strip().lower()
    notes = str(data.get("notes", "")).strip()[:500]

    if not isinstance(headline_id, int):
        return jsonify({"error": "headline_id must be an integer"}), 400
    if suggested_label not in VALID_LABELS:
        return jsonify({"error": "suggested_label must be positive, negative, or neutral"}), 400

    with get_conn() as conn:
        with conn.cursor() as cur:
            cur.execute(
                '''
                INSERT INTO drift_flags (headline_id, flagged_by, suggested_label, notes)
                VALUES (%s, %s, %s, %s)
                RETURNING id, headline_id, suggested_label, notes, created_at;
                ''',
                (headline_id, g.current_user["id"], suggested_label, notes),
            )
            flag = cur.fetchone()
        conn.commit()

    return jsonify({"flag": flag}), 201


if __name__ == "__main__":
    port = int(os.getenv("PORT", 5000))
    app.run(host="127.0.0.1", port=port, debug=False)
