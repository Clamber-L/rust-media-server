@echo off
REM iot-server 启动脚本 (Windows)

echo 🚀 Starting iot-server...
echo.

REM 检查配置文件
if not exist "config.toml" (
    echo ❌ config.toml not found!
    echo    Please copy config.example.toml to config.toml and edit it
    echo.
    echo    copy config.example.toml config.toml
    echo.
    exit /b 1
)

REM 设置日志级别
if "%RUST_LOG%"=="" (
    set RUST_LOG=iot_server=info,iot_codec=info
)

REM 启动服务
cargo run --bin iot-server --release
