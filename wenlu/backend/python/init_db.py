"""Explicitly initialize the legacy SQLite schema for local migration/testing.

Does not replace versioned migrations and must not be used to overwrite existing data.
"""
import os
import sqlite3
from pathlib import Path


def initialize_sqlite(path: str):
    if not path or path == ':memory:':
        raise ValueError('Provide a persistent SQLite file path')
    target = Path(path)
    target.parent.mkdir(parents=True, exist_ok=True)
    with sqlite3.connect(target, timeout=5) as connection:
        connection.execute('PRAGMA journal_mode=WAL')
        connection.execute('PRAGMA foreign_keys=ON')
        connection.executescript(Path(__file__).with_name('schema.sql').read_text(encoding='utf-8'))


if __name__ == '__main__':
    initialize_sqlite(os.environ.get('WENLU_DB_PATH', ''))
