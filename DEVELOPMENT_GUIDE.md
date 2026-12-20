# 开发指南 - Development Guide

本文档说明如何按需编译和运行项目中的应用。

## 🎯 快速开始

### 运行特定应用

```bash
# 方式 1: 使用脚本（推荐）
./scripts/dev-iot-api.sh      # 开发模式运行 iot-api
./scripts/dev-iot-server.sh   # 开发模式运行 iot-server
./scripts/run-iot-api.sh      # Release 模式运行 iot-api
./scripts/run-iot-server.sh   # Release 模式运行 iot-server

# 方式 2: 使用 cargo 命令
cargo run --package iot-api        # 开发模式
cargo run --package iot-api --release  # Release 模式
```

### 按需编译

```bash
# 只编译 iot-api 及其依赖
cargo build --package iot-api

# Release 模式编译
cargo build --package iot-api --release

# 简写形式
cargo build -p iot-api
cargo run -p iot-api
```

## 📦 应用列表

### IoT 相关
- **iot-api** - IoT 配置管理 API 服务
  ```bash
  cargo run -p iot-api
  ```
  
- **iot-server** - IoT 设备接入服务器
  ```bash
  cargo run -p iot-server
  ```

### 媒体相关
- **media-server** - 媒体流服务器
  ```bash
  cargo run -p media-server
  ```

- **sip-server** - SIP 协议服务器
  ```bash
  cargo run -p sip-server
  ```

## 🔍 常用命令

### 检查编译

```bash
# 快速检查（不生成可执行文件，速度最快）
cargo check -p iot-api

# 检查所有项目
cargo check --workspace
```

### 查看依赖树

```bash
# 查看 iot-api 的依赖树
cargo tree -p iot-api

# 只显示直接依赖
cargo tree -p iot-api --depth 1

# 查看特定依赖的使用情况
cargo tree -p iot-api -i tokio
```

### 清理构建产物

```bash
# 清理所有构建产物
cargo clean

# 只清理特定包（需要手动删除）
rm -rf target/debug/iot-api target/release/iot-api
```

## 🚀 编译模式对比

### 开发模式 (debug)

```bash
cargo run -p iot-api
# 或
cargo build -p iot-api
```

**特点**:
- ✅ 编译速度快（增量编译通常几秒）
- ✅ 包含调试信息
- ✅ 可以使用 debugger
- ❌ 运行速度慢
- ❌ 二进制文件大

**适用场景**: 日常开发、调试

### Release 模式 (release)

```bash
cargo run -p iot-api --release
# 或
cargo build -p iot-api --release
```

**特点**:
- ✅ 运行速度快（优化后）
- ✅ 二进制文件小
- ❌ 编译时间长（首次编译可能需要几分钟）
- ❌ 调试困难

**适用场景**: 生产部署、性能测试

## 📊 编译时间优化

### 1. 增量编译

Cargo 默认启用增量编译，修改代码后只重新编译变化的部分。

```bash
# 第一次编译：慢
cargo build -p iot-api

# 修改代码后再次编译：快
cargo build -p iot-api
```

### 2. 只检查不编译

```bash
# 比 build 快很多，只检查语法和类型
cargo check -p iot-api
```

### 3. 使用 cargo-watch

自动监听文件变化并重新编译：

```bash
# 安装
cargo install cargo-watch

# 使用
cargo watch -x "run -p iot-api"
```

### 4. 并行编译

Cargo 默认会并行编译，可以通过环境变量调整：

```bash
# 使用 8 个并行任务
cargo build -p iot-api -j 8
```

## 🔧 调试运行

### 设置日志级别

```bash
# 显示 debug 级别日志
RUST_LOG=debug cargo run -p iot-api

# 只显示特定模块的日志
RUST_LOG=iot_api=debug cargo run -p iot-api

# 多个模块
RUST_LOG=iot_api=debug,tower_http=debug cargo run -p iot-api
```

### 使用 rust-lldb/rust-gdb

```bash
# 编译 debug 版本
cargo build -p iot-api

# 使用 lldb 调试
rust-lldb target/debug/iot-api

# 使用 gdb 调试
rust-gdb target/debug/iot-api
```

## 📝 脚本说明

### 开发脚本

**dev-iot-api.sh** - 开发模式运行 iot-api
- 自动设置日志级别为 debug
- 使用 debug 模式（快速编译）
- 适合日常开发

**dev-iot-server.sh** - 开发模式运行 iot-server
- 同上

### 生产脚本

**run-iot-api.sh** - Release 模式运行 iot-api
- 检查配置文件是否存在
- 使用 release 模式（优化后的二进制）
- 适合生产部署

**run-iot-server.sh** - Release 模式运行 iot-server
- 同上

### 工具脚本

**build-all.sh** - 编译所有应用
- 一次性编译所有 apps
- 使用 release 模式
- 显示可执行文件位置

## 🎯 最佳实践

### 日常开发流程

```bash
# 1. 修改代码
vim apps/iot-api/src/handlers.rs

# 2. 快速检查语法
cargo check -p iot-api

# 3. 运行测试
cargo test -p iot-api

# 4. 本地运行
./scripts/dev-iot-api.sh

# 5. 验证功能
# ...

# 6. 提交代码
git add .
git commit -m "feat: xxx"
```

### 多应用开发

如果需要同时运行多个服务：

```bash
# 终端 1: 运行 iot-api
./scripts/dev-iot-api.sh

# 终端 2: 运行 iot-server  
./scripts/dev-iot-server.sh

# 或使用 tmux/screen 管理多个终端
```

### 生产部署

```bash
# 1. 编译 release 版本
cargo build -p iot-api --release

# 2. 二进制文件位置
# target/release/iot-api

# 3. 复制到部署目录
cp target/release/iot-api /opt/apps/

# 4. 配置 systemd 服务
# 见部署文档
```

## 🐛 常见问题

### Q: 编译太慢怎么办？

A: 
1. 使用 `cargo check` 代替 `cargo build`
2. 使用 debug 模式开发
3. 考虑使用 `mold` 链接器（Linux）或 `zld`（macOS）

### Q: 修改代码后需要重新编译所有依赖吗？

A: 不需要。Cargo 的增量编译只会重新编译变化的部分。

### Q: 如何只编译某个 crate？

A: 
```bash
# 编译 crate（但不会生成可执行文件）
cargo build -p iot-web-core

# 检查 crate
cargo check -p iot-web-core
```

### Q: workspace 中的共享依赖会重复编译吗？

A: 不会。Cargo 会共享编译结果，同一个依赖只编译一次。

### Q: 如何查看某个应用实际依赖了哪些 crate？

A:
```bash
cargo tree -p iot-api
```

## 📚 相关文档

- [Cargo Book](https://doc.rust-lang.org/cargo/)
- [WORKSPACE_STRUCTURE.md](./WORKSPACE_STRUCTURE.md) - Workspace 结构说明
- [VALIDATION_GUIDE.md](./VALIDATION_GUIDE.md) - 参数校验规范

---

**更新日期**: 2024-12-20  
**维护者**: 开发团队
