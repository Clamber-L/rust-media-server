#!/bin/bash
# 运行 iot-api 服务

set -e

cd "$(dirname "$0")/.."

# 检查配置文件
if [ ! -f "apps/iot-api/config.toml" ]; then
    echo "⚠️  配置文件不存在: apps/iot-api/config.toml"
    echo "请先创建配置文件"
    exit 1
fi

# 运行服务
echo "🚀 启动 iot-api 服务..."
cargo run --package iot-api --release
