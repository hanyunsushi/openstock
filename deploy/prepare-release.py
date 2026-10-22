"""Create an OpenStock-only rollback set on OCI; never stops a database."""
import json
import os
import subprocess
from datetime import datetime, timezone
from pathlib import Path

stamp = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ")
root = Path("/home/ubuntu/openstock")
backup = Path("/home/ubuntu/openstock-backups") / f"{stamp}-sso-console"
backup.mkdir(mode=0o700)


def run(args, **kwargs):
    return subprocess.run(args, check=True, **kwargs)


raw = run(["docker", "inspect", *subprocess.check_output(["docker", "ps", "-q"], text=True).split()], capture_output=True, text=True)
containers = json.loads(raw.stdout)
inventory = [{"name": c["Name"], "id": c["Id"], "image": c["Image"], "started": c["State"]["StartedAt"], "restarts": c["RestartCount"], "mounts": c["Mounts"]} for c in containers]
(backup / "containers.json").write_text(json.dumps(inventory, indent=2))
for c in containers:
    if c["Name"] in ["/openstock-openstock-1", "/openstock-market-adapter-1"]:
        image_name = "openstock-openstock" if c["Name"] == "/openstock-openstock-1" else "openstock-market-adapter"
        run(["docker", "tag", c["Image"], f"{image_name}:rollback-{stamp}"])
run(["tar", "-czf", str(backup / "source-config.tar.gz"), "--exclude=node_modules", "--exclude=.next", "--exclude=.git", "-C", str(root), "."])
env = {}
for line in (root / ".env").read_text().splitlines():
    if line and not line.lstrip().startswith("#") and "=" in line:
        key, value = line.split("=", 1)
        env[key] = value.strip().strip("\"'")
with (backup / "mongo.archive.gz").open("wb") as handle:
    run(["docker", "exec", "-e", "MONGODB_URI", "openstock-mongodb", "sh", "-c", 'exec mongodump --uri "$MONGODB_URI" --archive --gzip'], env={**os.environ, "MONGODB_URI": env["MONGODB_URI"]}, stdout=handle, stderr=subprocess.PIPE)
with (backup / "authentik-postgres.dump").open("wb") as handle:
    run(["docker", "exec", "authentik-oci-postgresql-1", "sh", "-c", 'exec pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc'], stdout=handle, stderr=subprocess.PIPE)
for path in backup.iterdir():
    path.chmod(0o600)
(backup / "receipt.json").write_text(json.dumps({"backup": str(backup), "rollback_image_stamp": stamp, "mongo_bytes": (backup/"mongo.archive.gz").stat().st_size, "idp_bytes": (backup/"authentik-postgres.dump").stat().st_size, "mongo_volume_preserved": True}, indent=2))
print((backup / "receipt.json").read_text())
