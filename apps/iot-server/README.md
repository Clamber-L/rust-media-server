# iot-server - 设备接入服务

物联网设备接入服务，负责 TCP/MQTT 协议解析和数据上报。

## 技术栈

- Rust + Tokio
- iot-codec

## 快速开始

```bash
# 配置
cp config.example.toml config.toml
vim config.toml

# 运行
cargo run --release
```

## 文档

完整的后端开发文档请查看：

**[后端开发文档](../docs/文档/后端开发文档.md)**

包含：
- 系统架构
- 核心特性
- HTTP 接口
- 配置说明
- 数据流
- 部署指南
