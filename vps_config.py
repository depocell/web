"""
vps_config.py — Konfigurasi koneksi VPS terpusat.

Kredensial dibaca dari environment atau file .env di root repo (gitignored).
JANGAN pernah menaruh password langsung di kode.

Semua script dapat memakai:
    from vps_config import HOST, PORT, USER, get_ssh_client, load_env
"""

import os

import paramiko

BASE_DIR = os.path.dirname(os.path.abspath(__file__))


def load_env():
    """Muat file .env tanpa dependensi eksternal (tidak menimpa env existing)."""
    path = os.path.join(BASE_DIR, ".env")
    if not os.path.exists(path):
        return
    with open(path, "r", encoding="utf-8") as fh:
        for raw in fh:
            line = raw.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            key, value = line.split("=", 1)
            os.environ.setdefault(key.strip(), value.strip().strip('"').strip("'"))


load_env()

HOST = os.environ.get("VPS_HOST", "185.205.222.170")
PORT = int(os.environ.get("VPS_PORT", "22"))
USER = os.environ.get("VPS_USER", "root")
PASS = os.environ.get("VPS_PASS", "")


def get_ssh_client(timeout=25):
    """Buat koneksi SSH: coba SSH key dulu, fallback ke password dari .env."""
    client = paramiko.SSHClient()
    client.set_missing_host_key_policy(paramiko.AutoAddPolicy())

    key_path = os.path.expanduser("~/.ssh/id_ed25519")
    if os.path.exists(key_path):
        try:
            pkey = paramiko.Ed25519Key.from_private_key_file(key_path)
            client.connect(
                HOST, port=PORT, username=USER, pkey=pkey,
                timeout=timeout, banner_timeout=timeout, auth_timeout=timeout,
                allow_agent=False, look_for_keys=False,
            )
            return client
        except Exception:
            client.close()
            client = paramiko.SSHClient()
            client.set_missing_host_key_policy(paramiko.AutoAddPolicy())

    if not PASS:
        raise RuntimeError(
            "VPS_PASS kosong. Isi VPS_PASS di .env atau pasang SSH key di VPS."
        )

    client.connect(
        HOST, port=PORT, username=USER, password=PASS,
        timeout=timeout, banner_timeout=timeout, auth_timeout=timeout,
        allow_agent=False, look_for_keys=False,
    )
    return client
