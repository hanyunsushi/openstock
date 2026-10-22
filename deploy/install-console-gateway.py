"""Apply an additive OpenStock gateway patch without replacing the bind-mounted inode."""
import hashlib
import os
from pathlib import Path
import sys

candidate, target, backup = map(Path, sys.argv[1:4])
expected_sha = sys.argv[4]
current = target.read_bytes()
assert hashlib.sha256(current).hexdigest() == expected_sha, 'Gateway changed; inspect before retrying.'
proposed = candidate.read_text()
upstream = 'upstream console_openstock_backend { server 127.0.0.1:3010; }\n'
log_rule = '    ~^/api/openstock/auth/callback/ 0;\n'
start = proposed.index('    # OpenStock has an independent host-only session and fixed Console callback.\n')
end = proposed.index('    location = /setup/status {', start)
base = proposed[:start] + proposed[end:]
assert base.count(upstream) == 1 and base.count(log_rule) == 1
base = base.replace(upstream, '').replace(log_rule, '')
assert base.encode() == current, 'Patch alters another gateway route.'
if backup.exists():
    assert backup.read_bytes() == current, 'Existing backup differs; preserve it and inspect.'
else:
    with backup.open('xb') as handle:
        handle.write(current)
os.chmod(backup, 0o600)
inode = target.stat().st_ino
with target.open('wb') as handle:
    handle.write(proposed.encode())
    handle.flush()
    os.fsync(handle.fileno())
assert target.stat().st_ino == inode
print('Only OpenStock upstream, API location and callback log suppression added; inode preserved.')
