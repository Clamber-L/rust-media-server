#!/bin/bash
# 编译所有应用

set -e

cd "$(dirname "$0")/.."

echo "🔨 编译所有应用..."

apps=("iot-api" "iot-server" "media-server" "sip-server")

for app in "${apps[@]}"; do
    echo "  编译 $app..."
    cargo build --package "$app" --release
done

echo "✅ 所有应用编译完成"
echo ""
echo "可执行文件位置:"
for app in "${apps[@]}"; do
    echo "  target/release/$app"
done
