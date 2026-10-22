"""Apply only OpenStock's server-side identity settings; never print credentials."""
import os
import secrets
from pathlib import Path

root = Path('/home/ubuntu/openstock')
lines = (root / '.env').read_text().splitlines()
source = Path('/home/ubuntu/openstock-backups/openstock-oidc.env')
updates = dict(line.split('=',1) for line in source.read_text().splitlines() if '=' in line)
allowed = {'AUTHENTIK_CLIENT_ID','AUTHENTIK_CLIENT_SECRET','AUTHENTIK_DISCOVERY_URL','AUTHENTIK_EXPECTED_ISSUER','AUTHENTIK_ADMIN_GROUP','AUTHENTIK_GROUPS_CLAIM','CONSOLE_OPENSTOCK_URL'}
assert set(updates) == allowed
current = dict(line.split('=',1) for line in lines if '=' in line and not line.lstrip().startswith('#'))
if not current.get('BINANCE_CREDENTIALS_ENCRYPTION_KEY','').strip():
    updates['BINANCE_CREDENTIALS_ENCRYPTION_KEY'] = secrets.token_hex(32)
output=[]
for line in lines:
    key=line.split('=',1)[0]
    if key == 'BETTER_AUTH_COOKIE_DOMAIN':
        continue
    if key in updates:
        output.append(f'{key}={updates.pop(key)}')
    else:
        output.append(line)
output.extend(f'{key}={value}' for key,value in updates.items())
target=root/'.env.incoming'
fd=os.open(target,os.O_WRONLY|os.O_CREAT|os.O_EXCL,0o600)
with os.fdopen(fd,'w') as handle:
    handle.write('\n'.join(output)+'\n')
os.replace(target,root/'.env')
source.unlink()
print('OpenStock OIDC configured; encryption key ready; database/provider values preserved; no parent-domain cookie.')
