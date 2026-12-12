"""Export locally stored Nehar Travels enquiries to a private CSV file."""

from __future__ import annotations

import argparse
import csv
import json
import sqlite3
from pathlib import Path

from server import DATA_ROOT, DATABASE_PATH


def spreadsheet_safe(value: str) -> str:
    if value.startswith(("=", "+", "-", "@", "\t", "\r")):
        return "'" + value
    return value


def main() -> None:
    parser = argparse.ArgumentParser(description="Export Nehar Travels enquiries to CSV.")
    parser.add_argument("--kind", choices=("all", "quote", "contact"), default="all")
    parser.add_argument("--output", type=Path, help="CSV output path (default: private data folder).")
    args = parser.parse_args()

    if not DATABASE_PATH.exists():
        raise SystemExit("No enquiries database exists yet. Start the server and receive a form submission first.")
    output = args.output or (DATA_ROOT / f"inquiries-{args.kind}.csv")
    output.parent.mkdir(parents=True, exist_ok=True)

    with sqlite3.connect(DATABASE_PATH) as connection:
        if args.kind == "all":
            rows = connection.execute(
                "SELECT id, kind, received_at, name, email, payload FROM inquiries ORDER BY id"
            ).fetchall()
        else:
            rows = connection.execute(
                "SELECT id, kind, received_at, name, email, payload FROM inquiries WHERE kind = ? ORDER BY id",
                (args.kind,),
            ).fetchall()

    with output.open("w", encoding="utf-8-sig", newline="") as csv_file:
        writer = csv.writer(csv_file)
        writer.writerow(("ID", "Type", "Received at (UTC)", "Name", "Email", "Request details"))
        for record_id, kind, received_at, name, email, payload in rows:
            details = json.dumps(json.loads(payload), ensure_ascii=False)
            writer.writerow((record_id, kind, received_at, spreadsheet_safe(name), spreadsheet_safe(email), spreadsheet_safe(details)))

    print(f"Exported {len(rows)} enquiries to {output.resolve()}")


if __name__ == "__main__":
    main()
