"""
scripts/backup_db.py — Backup aman database utama Web Report.

- Snapshot memakai SQLite Backup API (aman walau server sedang berjalan).
- Hasil dikompres gzip ke MASTER/backups/.
- Retensi: 7 hari terakhir disimpan harian, lalu 1 backup per minggu
  sampai 30 hari, sisanya dihapus.

Jalankan manual : python scripts/backup_db.py
Terjadwal      : Windows Task "WebReport-DB-Backup" (harian 23:30)
"""

import datetime
import glob
import gzip
import os
import re
import shutil
import sqlite3
import sys
import tempfile

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC_DB = os.path.join(BASE_DIR, "MASTER", "master_data.db")
BACKUP_DIR = os.path.join(BASE_DIR, "MASTER", "backups")

DAILY_KEEP_DAYS = 7
WEEKLY_KEEP_DAYS = 30
NAME_RE = re.compile(r"master_data_(\d{4}-\d{2}-\d{2})_(\d{6})\.db\.gz$")


def log(msg):
    print(f"[{datetime.datetime.now():%Y-%m-%d %H:%M:%S}] {msg}")


def make_snapshot():
    if not os.path.exists(SRC_DB):
        log(f"ERROR: database tidak ditemukan: {SRC_DB}")
        return None

    os.makedirs(BACKUP_DIR, exist_ok=True)
    now = datetime.datetime.now()
    name = f"master_data_{now:%Y-%m-%d_%H%M%S}.db.gz"
    target = os.path.join(BACKUP_DIR, name)

    fd, tmp_db = tempfile.mkstemp(suffix=".db", dir=BACKUP_DIR)
    os.close(fd)
    try:
        src = sqlite3.connect(f"file:{SRC_DB}?mode=ro", uri=True)
        dst = sqlite3.connect(tmp_db)
        try:
            src.backup(dst)
        finally:
            dst.close()
            src.close()

        with open(tmp_db, "rb") as f_in, gzip.open(target, "wb", compresslevel=6) as f_out:
            shutil.copyfileobj(f_in, f_out)
    finally:
        if os.path.exists(tmp_db):
            os.remove(tmp_db)

    size_mb = os.path.getsize(target) / (1024 * 1024)
    log(f"Backup dibuat: {name} ({size_mb:.2f} MB)")
    return target


def prune_backups():
    now = datetime.datetime.now()
    entries = []
    for path in glob.glob(os.path.join(BACKUP_DIR, "master_data_*.db.gz")):
        m = NAME_RE.search(os.path.basename(path))
        if not m:
            continue
        ts = datetime.datetime.strptime(f"{m.group(1)} {m.group(2)}", "%Y-%m-%d %H%M%S")
        entries.append((ts, path))

    entries.sort(key=lambda x: x[0])
    keep = set()
    weekly_best = {}

    for ts, path in entries:
        age_days = (now - ts).days
        if age_days <= DAILY_KEEP_DAYS:
            keep.add(path)
        elif age_days <= WEEKLY_KEEP_DAYS:
            iso = ts.isocalendar()[:2]
            if iso not in weekly_best or ts > weekly_best[iso][0]:
                weekly_best[iso] = (ts, path)
        # lebih tua dari WEEKLY_KEEP_DAYS: tidak masuk keep

    for _, path in weekly_best.values():
        keep.add(path)

    removed = 0
    for _, path in entries:
        if path not in keep:
            try:
                os.remove(path)
                removed += 1
            except OSError as e:
                log(f"Gagal hapus {os.path.basename(path)}: {e}")

    log(f"Retensi: {len(keep)} backup disimpan, {removed} lama dihapus.")
    return len(keep), removed


def main():
    log("Mulai backup master_data.db...")
    if make_snapshot() is None:
        return 1
    prune_backups()
    log("Selesai.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
