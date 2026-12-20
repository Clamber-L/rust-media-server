# iot-api - IoT 配置管理服务

物联网协议配置管理的后端 API 服务。

## 技术栈

- Rust + Axum
- SQLx + MySQL

## 快速开始

```bash
# 配置
cp config.example.toml config.toml
vim config.toml

# 运行
cargo run --package iot-api --release
```

## 文档

完整的后端开发文档请查看：

**[后端开发文档](../docs/文档/后端开发文档.md)**

包含：
- 系统架构
- API 接口
- 数据模型
- 协议定义格式
- 部署指南
