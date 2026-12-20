# Rust Media Server - Workspace 结构说明

本文档说明项目的 Workspace 组织结构和依赖管理。

## 📁 项目结构

```
rust-media-server/
├── Cargo.toml              # Workspace 根配置
├── crates/                 # 核心库
│   ├── media-common/       # 通用工具和类型
│   ├── media-transport/    # 传输层抽象
│   ├── media-protocol/     # 协议定义
│   ├── media-core/         # 核心功能
│   ├── sip-core/           # SIP 协议
│   ├── gb28181/            # GB28181 协议
│   ├── media-rtsp/         # RTSP 协议
│   ├── media-rtmp/         # RTMP 协议
│   ├── media-hls/          # HLS 协议
│   ├── media-webrtc/       # WebRTC 支持
│   ├── iot-codec/          # IoT 编解码
│   ├── iot-web-core/       # Web 核心库 (重命名自 iot-web)
│   ├── media-api/          # API 层
│   └── media-record/       # 录制功能
├── apps/                   # 应用服务
│   ├── sip-server/         # SIP 服务器
│   ├── media-server/       # 媒体服务器
│   ├── iot-server/         # IoT 设备接入服务器
│   └── iot-api/            # IoT 配置管理 API
└── apps/docs/文档/          # 项目文档
    ├── README.md           # 文档索引
    ├── 前端开发文档.md      # 前端完整文档
    └── 后端开发文档.md      # 后端完整文档
```

## 🎯 组织原则

### 1. Crates 组织

遵循 im-project 的设计模式，将核心功能拆分为独立的 crates：

- **核心库 (Core Libraries)**: 基础功能和通用工具
- **协议库 (Protocol Libraries)**: 各种媒体协议实现
- **IoT 核心库 (IoT Core Libraries)**: IoT 设备相关功能
- **功能库 (Feature Libraries)**: 特定功能实现

apps/                   # 应用服务层，每个服务是一个独立的可执行程序：

- 依赖 crates 中的库
- 提供特定的业务功能
- 可独立部署和运行

## 📦 依赖管理

### Workspace 依赖

根 `Cargo.toml` 定义了所有共享依赖：

```toml
[workspace.dependencies]
# 项目内部依赖
media-common = { path = "crates/media-common" }
iot-web-core = { path = "crates/iot-web-core" }
# ... 其他内部依赖

# 外部依赖
tokio = { version = "1.40", features = ["full"] }
axum = { version = "0.7", features = [...] }
# ... 其他外部依赖
```

### 使用 Workspace 依赖

各 crate 和 app 通过 `workspace = true` 引用共享依赖：

```toml
[dependencies]
tokio = { workspace = true }
iot-web-core = { workspace = true }
```

## 🔄 重构说明

### iot-web → iot-web-core

**原因**: 
- 避免与前端项目 `iot-web-config` 命名混淆
- 明确其作为核心库的定位
- 遵循 Rust 社区命名规范

**影响范围**:
- 包名: `iot-web` → `iot-web-core`
- 导入语句: `use iot_web::*` → `use iot_web_core::*`
- Workspace 成员和依赖声明

### 统一依赖管理

**目标**:
- 减少版本冲突
- 简化依赖升级
- 提高构建速度（Cargo 缓存优化）

**实施**:
1. 将常用依赖提升到 workspace 级别
2. 各 crate 通过 `workspace = true` 引用
3. 只在特殊情况下覆盖版本

## 🛠 开发指南

### 添加新的 Crate

1. 在 `crates/` 目录创建新 crate
2. 在根 `Cargo.toml` 的 `members` 中添加
3. 如果需要被其他 crate 使用，在 `[workspace.dependencies]` 中添加

```toml
[workspace]
members = [
    "crates/new-crate",
    # ...
]

[workspace.dependencies]
new-crate = { path = "crates/new-crate" }
```

### 添加新的 App

1. 在 `apps/` 目录创建新应用
2. 在根 `Cargo.toml` 的 `members` 中添加
3. 在应用的 `Cargo.toml` 中声明 `[[bin]]`

```toml
[[bin]]
name = "my-app"
path = "src/main.rs"
```

### 依赖版本管理

**优先级**:
1. 使用 workspace 依赖: `{ workspace = true }`
2. 临时覆盖版本: `{ version = "x.y.z" }`
3. 添加新依赖时，考虑是否应提升到 workspace 级别

## 📊 编译配置

### 开发配置 (dev)

```toml
[profile.dev]
opt-level = 0
split-debuginfo = "off"
```

- 快速编译
- 保留调试信息
- 适合开发调试

### 发布配置 (release)

```toml
[profile.release]
opt-level = 3
debug = true
lto = true
```

- 最大优化
- 链接时优化 (LTO)
- 保留符号用于性能分析

## 🔍 常用命令

```bash
# 检查整个 workspace
cargo check --workspace

# 构建整个 workspace
cargo build --workspace

# 运行特定应用
cargo run --package iot-server
cargo run --package iot-api

# 测试整个 workspace
cargo test --workspace

# 清理构建产物
cargo clean
```

## 📝 参考

- [Rust Cargo Workspace](https://doc.rust-lang.org/cargo/reference/workspaces.html)
- [im-project 仓库](https://github.com/Clamber-L/im-project)
- 项目文档: `apps/docs/文档/`
