#!/bin/bash
# 运行 iot-server 服务

set -e

cd "$(dirname "$0")/.."

# 检查配置文件
if [ ! -f "apps/iot-server/config.toml" ]; then
    echo "⚠️  配置文件不存在: apps/iot-server/config.toml"
    echo "请先创建配置文件"
    exit 1
fi

# 运行服务
echo "🚀 启动 iot-server 服务..."
cargo run --package iot-server --release
