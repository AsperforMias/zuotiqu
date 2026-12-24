#!/bin/sh
# 开选择器：sh kit/start.sh <选择器目录> [--port 47730] [--out 答案目录] [--fresh]
exec node "$(dirname "$0")/ctl.js" start "$@"
