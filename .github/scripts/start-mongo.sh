#!/usr/bin/env bash
set -euo pipefail

docker run --detach --name toolshare-ci-mongo \
  --publish 127.0.0.1:27017:27017 \
  mongo:7.0 --replSet rs0 --bind_ip_all

for attempt in {1..30}; do
  if docker exec toolshare-ci-mongo mongosh --quiet --eval 'db.adminCommand({ping: 1})' >/dev/null 2>&1; then
    break
  fi
  sleep 2
done

docker exec toolshare-ci-mongo mongosh --quiet --eval \
  'rs.initiate({_id: "rs0", members: [{_id: 0, host: "127.0.0.1:27017"}]})'

for attempt in {1..30}; do
  if docker exec toolshare-ci-mongo mongosh --quiet --eval 'quit(db.hello().isWritablePrimary ? 0 : 1)' >/dev/null 2>&1; then
    exit 0
  fi
  sleep 2
done
echo 'MongoDB replica set did not become writable.' >&2
exit 1
