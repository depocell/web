import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from vps_config import get_ssh_client

def main():
    ssh = get_ssh_client(timeout=15)

    cmd = """
    echo "=== GIT STATUS ==="
    git -C /var/www/webreport status -s
    echo "=== MASTER DB ==="
    ls -lh /var/www/webreport/MASTER/master_data.db
    """
    stdin, stdout, stderr = ssh.exec_command(cmd)
    print(stdout.read().decode())
    ssh.close()

if __name__ == "__main__":
    main()
