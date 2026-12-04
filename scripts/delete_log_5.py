import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from vps_config import get_ssh_client

ssh = get_ssh_client(timeout=15)
cmd = """python3 -c "
import sqlite3
conn = sqlite3.connect('/var/www/webreport/MASTER/master_data.db')
conn.execute('DELETE FROM survey_churn_logs WHERE id = 5')
conn.commit()
conn.close()
print('Log #5 deleted successfully from VPS DB')
" """
stdin, stdout, stderr = ssh.exec_command(cmd)
print(stdout.read().decode())
ssh.close()
