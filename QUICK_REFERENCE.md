# 快速参考 - Quick Reference

## 🚀 常用命令速查

### 运行应用（最常用）

```bash
# 开发模式（快速编译）
cargo run -p iot-api           # 运行 iot-api
cargo run -p iot-server        # 运行 iot-server

# 或使用脚本
./scripts/dev-iot-api.sh
./scripts/dev-iot-server.sh

# Release 模式（优化后）
cargo run -p iot-api --release
./scripts/run-iot-api.sh
```

### 编译

```bash
# 只编译，不运行
cargo build -p iot-api         # 开发模式
cargo build -p iot-api -r      # Release 模式 (-r 是 --release 的简写)

# 快速检查（最快，不生成可执行文件）
cargo check -p iot-api
```

### 测试

```bash
# 运行测试
cargo test -p iot-api          # 测试 iot-api
cargo test -p iot-web-core     # 测试 crate
cargo test --workspace         # 测试所有

# 运行特定测试
cargo test -p iot-api test_name
```

### 查看信息

```bash
# 查看依赖树
cargo tree -p iot-api          # 完整依赖树
cargo tree -p iot-api --depth 1  # 只看直接依赖

# 查看过时的依赖
cargo outdated

# 查看可执行文件
ls -lh target/release/iot-*
```

### 清理

```bash
cargo clean                    # 清理所有
rm -rf target/debug/iot-*      # 只清理 debug
rm -rf target/release/iot-*    # 只清理 release
```

## 📦 应用列表

| 应用 | 说明 | 命令 |
|-----|------|------|
| iot-api | IoT 配置管理 API | `cargo run -p iot-api` |
| iot-server | IoT 设备接入 | `cargo run -p iot-server` |
| media-server | 媒体流服务器 | `cargo run -p media-server` |
| sip-server | SIP 协议服务器 | `cargo run -p sip-server` |

## 🔍 核心 Crates

| Crate | 说明 | 依赖者 |
|-------|------|--------|
| iot-web-core | Web 核心库 | iot-api |
| iot-codec | IoT 编解码 | iot-api, iot-server |
| media-common | 通用工具 | iot-server, media-* |

## ⚡ 编译速度对比

| 命令 | 速度 | 用途 |
|-----|------|------|
| `cargo check -p xxx` | ⚡⚡⚡ 最快 | 检查语法 |
| `cargo build -p xxx` | ⚡⚡ 快 | 开发调试 |
| `cargo build -p xxx -r` | ⚡ 慢 | 生产部署 |

## 🎯 典型工作流

### 开发新功能

```bash
# 1. 修改代码
vim apps/iot-api/src/handlers.rs

# 2. 快速检查
cargo check -p iot-api

# 3. 运行
cargo run -p iot-api

# 4. 测试
cargo test -p iot-api
```

### 调试问题

```bash
# 1. 设置日志级别
RUST_LOG=debug cargo run -p iot-api

# 2. 或使用脚本（自动设置日志）
./scripts/dev-iot-api.sh

# 3. 查看详细编译过程
cargo build -p iot-api -vv
```

### 生产部署

```bash
# 1. Release 编译
cargo build -p iot-api --release

# 2. 检查二进制
ls -lh target/release/iot-api

# 3. 运行测试
./target/release/iot-api --version
```

## 💡 实用技巧

### 编译时显示时间

```bash
cargo build -p iot-api --timings
# 会生成 cargo-timing.html 显示编译各阶段耗时
```

### 只编译依赖（不编译应用本身）

```bash
# 预编译所有依赖
cargo build -p iot-api --lib
```

### 监听文件变化自动重新编译

```bash
# 安装 cargo-watch
cargo install cargo-watch

# 监听并运行
cargo watch -x "run -p iot-api"
```

### 并行度控制

```bash
# 限制并行数（适合内存不足时）
cargo build -p iot-api -j 2

# 使用所有 CPU 核心
cargo build -p iot-api -j $(nproc)
```

## 🐛 问题排查

### 编译错误

```bash
# 1. 清理后重新编译
cargo clean
cargo build -p iot-api

# 2. 更新依赖
cargo update

# 3. 检查特定依赖版本
cargo tree -p iot-api -i sqlx
```

### 运行错误

```bash
# 查看详细日志
RUST_LOG=trace cargo run -p iot-api

# 查看 backtrace
RUST_BACKTRACE=1 cargo run -p iot-api

# 完整 backtrace
RUST_BACKTRACE=full cargo run -p iot-api
```

## 📚 更多文档

- **详细指南**: [DEVELOPMENT_GUIDE.md](./DEVELOPMENT_GUIDE.md)
- **项目结构**: [WORKSPACE_STRUCTURE.md](./WORKSPACE_STRUCTURE.md)
- **参数校验**: [VALIDATION_GUIDE.md](./VALIDATION_GUIDE.md)
- **脚本说明**: [scripts/README.md](./scripts/README.md)

## 🔗 常用链接

- [Cargo Book](https://doc.rust-lang.org/cargo/)
- [Rust by Example](https://doc.rust-lang.org/rust-by-example/)
- [项目后端文档](./apps/docs/文档/后端开发文档.md)
