import os
import sys
import paramiko
import time

HOST = "45.66.153.150"
PORT = 20277
USER = "root"
PASS = "P@sha057614"

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def deploy():
    print(f"=== [1/4] Connecting SSH/SFTP to VPS {HOST}:{PORT} ===")
    transport = paramiko.Transport((HOST, PORT))
    transport.connect(username=USER, password=PASS)
    sftp = paramiko.SFTPClient.from_transport(transport)

    ssh = paramiko.SSHClient()
    ssh.set_missing_host_key_policy(paramiko.AutoAddPolicy())
    ssh.connect(HOST, port=PORT, username=USER, password=PASS, timeout=30)
    print("SSH & SFTP connected successfully.")

    # 1. Git pull origin main
    print("\n=== [2/4] Pulling latest code on VPS ===")
    stdin, stdout, stderr = ssh.exec_command("git -C /var/www/webreport pull origin main")
    print(stdout.read().decode())
    print(stderr.read().decode())

    # 2. Upload master_data.db
    local_db = os.path.join(BASE_DIR, "MASTER", "master_data.db")
    remote_db = "/var/www/webreport/MASTER/master_data.db"
    size_mb = os.path.getsize(local_db) / (1024 * 1024)
    print(f"\n=== [3/4] Uploading {local_db} ({size_mb:.2f} MB) to VPS ===")
    sftp.put(local_db, remote_db)
    print("master_data.db uploaded successfully.")

    sftp.close()
    transport.close()

    # 3. Restart service
    print("\n=== [4/4] Restarting webreport service ===")
    stdin, stdout, stderr = ssh.exec_command("systemctl restart webreport")
    print(stdout.read().decode())
    print(stderr.read().decode())

    print("Waiting 5 seconds for services to warm up...")
    time.sleep(5)

    # 4. Verification
    print("\n=== [VERIFICATION] Checking Service Status ===")
    verify_cmd = """
    echo "--- Systemd Service Status ---"
    systemctl is-active webreport

    echo "--- Web Report Candidates sample ---"
    curl -s "http://127.0.0.1:8000/api/survey/candidates?brand=ASTAGA&year=2026&month=2026-10" | head -c 250
    echo ""
    """
    stdin, stdout, stderr = ssh.exec_command(verify_cmd)
    print(stdout.read().decode())
    print(stderr.read().decode())

    ssh.close()
    print("\n[SUCCESS] VPS Deployment Finished!")

if __name__ == "__main__":
    deploy()
