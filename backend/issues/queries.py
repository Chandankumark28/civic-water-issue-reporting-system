"""
Hand-written SQL for reporting. Kept parameterised and ANSI-compatible so it runs on
SQLite, PostgreSQL and MySQL alike.
"""
from django.db import connection

from .models import Issue

WARD_PERFORMANCE_SQL = f"""
    SELECT
        ward,
        COUNT(*)                                                       AS total,
        SUM(CASE WHEN status = %s THEN 1 ELSE 0 END)                   AS resolved,
        SUM(CASE WHEN status NOT IN (%s, %s) THEN 1 ELSE 0 END)        AS open,
        SUM(CASE WHEN severity IN (%s, %s) THEN 1 ELSE 0 END)          AS high_priority
    FROM {Issue._meta.db_table}
    WHERE ward <> ''
    GROUP BY ward
    ORDER BY total DESC
    LIMIT %s
"""


def ward_performance(limit=8):
    params = [
        Issue.Status.RESOLVED,
        Issue.Status.RESOLVED, Issue.Status.REJECTED,
        Issue.Severity.HIGH, Issue.Severity.CRITICAL,
        limit,
    ]
    with connection.cursor() as cursor:
        cursor.execute(WARD_PERFORMANCE_SQL, params)
        cols = [c[0] for c in cursor.description]
        rows = [dict(zip(cols, row)) for row in cursor.fetchall()]
    for row in rows:
        row["resolution_rate"] = round(100 * (row["resolved"] or 0) / row["total"], 1) if row["total"] else 0
    return rows
