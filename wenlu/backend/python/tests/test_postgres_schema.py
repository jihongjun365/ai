"""Guard the inventory of the proposed PostgreSQL schema against the SQLite baseline."""
import re
import sqlite3
from pathlib import Path
from wenlu.backend.python import app
from wenlu.backend.python.init_db import initialize_sqlite


def test_postgres_schema_contains_all_baseline_tables(tmp_path, monkeypatch):
    path=tmp_path/'inventory.sqlite'
    initialize_sqlite(str(path))
    monkeypatch.setattr(app, 'DB_PATH', str(path))
    app.initialize()
    with sqlite3.connect(path) as connection:
        tables={row[0] for row in connection.execute("SELECT name FROM sqlite_master WHERE type='table' AND name LIKE 'wl_%'")}
    schema=Path(__file__).parents[1].joinpath('migrations/postgres/002_wenlu_schema.sql').read_text()
    postgres_tables=set(re.findall(r'CREATE TABLE (wl_\w+)',schema))
    assert tables == postgres_tables
    assert 'REVOKE ALL ON ALL TABLES' in schema
    assert 'REVOKE ALL ON ALL SEQUENCES' in schema
