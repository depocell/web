import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from vps_config import get_ssh_client

ssh = get_ssh_client(timeout=15)

cmd = """
git -C /var/www/webreport pull origin main
systemctl restart webreport
sleep 3
systemctl is-active webreport
"""
stdin, stdout, stderr = ssh.exec_command(cmd)
print(stdout.read().decode())
print(stderr.read().decode())
ssh.close()
