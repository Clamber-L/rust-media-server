#!/bin/bash

# iot-server 启动脚本

set -e

echo "🚀 Starting iot-server..."
echo ""

# 检查配置文件
if [ ! -f "config.toml" ]; then
    echo "❌ config.toml not found!"
    echo "   Please copy config.example.toml to config.toml and edit it"
    echo ""
    echo "   cp config.example.toml config.toml"
    echo ""
    exit 1
fi

# 设置日志级别（可通过环境变量覆盖）
export RUST_LOG=${RUST_LOG:-"iot_server=info,iot_codec=info"}

# 启动服务
cargo run --bin iot-server --release
