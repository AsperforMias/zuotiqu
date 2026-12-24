#!/bin/sh
# 关选择器，只停自己记下的进程号：sh kit/stop.sh <选择器目录> [--port 47730] [--out 答案目录]
exec node "$(dirname "$0")/ctl.js" stop "$@"
