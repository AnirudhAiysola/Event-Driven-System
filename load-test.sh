#!/bin/bash
EVENT="cccccccc-cccc-cccc-cccc-cccccccccccc"
USER="11111111-1111-1111-1111-111111111111"

for i in {1..50}; do
  curl -s http://localhost:4000/ \
    -H 'content-type: application/json' \
    -H "x-user-id: $USER" \
    -d "{\"query\":\"mutation { createOrder(eventId: \\\"$EVENT\\\", quantity: 1) { id } }\"}" \
    > /dev/null &
done
wait
echo "done"