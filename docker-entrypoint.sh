#!/bin/sh
set -e

API_ORIGIN="${API_ORIGIN:-http://127.0.0.1:8000}"

envsubst '$API_ORIGIN' < /etc/nginx/templates/nginx.conf.template > /etc/nginx/conf.d/default.conf

exec nginx -g 'daemon off;'