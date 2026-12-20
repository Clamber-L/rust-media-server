#!/bin/bash
# 开发模式运行 iot-server（快速编译）

set -e

cd "$(dirname "$0")/.."

# 设置日志级别
export RUST_LOG=iot_server=debug,tower_http=debug

# 运行服务
echo "🔧 开发模式启动 iot-server..."
cargo run --package iot-server
