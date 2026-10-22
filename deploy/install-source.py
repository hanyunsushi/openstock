"""Replace only OCI's OpenStock source, retaining its private runtime env and old tree."""
import hashlib
import json
import os
import shutil
import subprocess
import sys
from pathlib import Path

root=Path('/home/ubuntu/openstock')
source, old = map(Path, sys.argv[1:3])
backup_root = Path('/home/ubuntu/openstock-backups')
assert source.parent.resolve() == backup_root and old.parent.resolve() == backup_root
assert root.is_dir() and source.is_dir() and not old.exists()
assert (root/'.env').is_file() and not (source/'.env').exists()
for name in ('docker-compose.yml','Dockerfile','package-lock.json'):
    assert (source/name).is_file()
for name in ('openstock-openstock-1','openstock-market-adapter-1'):
    mounts=json.loads(subprocess.check_output(['docker','inspect','--format','{{json .Mounts}}',name]))
    assert not any(mount.get('Source','').startswith(str(root)) for mount in mounts)
shutil.copy2(root/'.env',source/'.env')
(source/'.env').chmod(0o600)
digest=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
assert digest(root/'.env')==digest(source/'.env')
os.rename(root,old)
try:
    os.rename(source,root)
except Exception:
    os.rename(old,root)
    raise
print('OpenStock source installed; private .env identical; old source retained; no database mounts changed.')
