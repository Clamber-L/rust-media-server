# rust-media-server 项目结构

这是一个包含多个服务的 Rust workspace 项目。

## 项目组成

### 核心库（crates/）

- `media-common` - 媒体服务通用工具
- `sip-core` - SIP 协议核心
- `gb28181` - GB28181 国标协议
- `media-transport` - 媒体传输层
- `media-protocol` - 媒体协议（H.264/H.265）
- `media-core` - 媒体核心（流、会话、广播）
- `media-rtsp` - RTSP 协议
- `media-rtmp` - RTMP 协议
- `media-hls` - HLS 协议
- `media-webrtc` - WebRTC 支持
- `media-api` - 媒体 API
- `media-record` - 媒体录制
- **`iot-codec`** - **IoT 协议编解码库（新增）**

### 应用服务（apps/）

- `sip-server` - SIP 服务器
- `media-server` - 媒体服务器
- **`iot-server`** - **IoT 设备接入服务器（新增）**

### 文档（apps/docs/）

- `文档/` - 设计文档
  - `2026-12-17-iot-server-design.md` - iot-server 详细设计文档
- `协议/` - 协议规范文档

## iot-server 子项目（本次完善重点）

### 目录结构

```
crates/iot-codec/              # 核心编解码库（纯库，无 IO）
├── src/
│   ├── lib.rs                 # 库入口
│   ├── definition.rs          # 协议定义数据结构（400+ 行）
│   ├── framing.rs             # 分帧器
│   ├── decoder.rs             # 解码器
│   ├── encoder.rs             # 编码器
│   ├── checksum.rs            # 校验和
│   └── error.rs               # 错误类型
└── Cargo.toml

apps/iot-server/               # IoT 服务器应用
├── src/
│   ├── main.rs                # 入口
│   ├── config.rs              # 配置管理
│   ├── protocol/              # 协议管理
│   │   ├── loader.rs          # 从 MySQL 加载
│   │   └── registry.rs        # 运行时缓存
│   ├── tcp/                   # TCP 接入
│   │   ├── listener.rs
│   │   ├── connection.rs
│   │   └── registry.rs
│   ├── mqtt/                  # MQTT 接入
│   │   └── client.rs
│   ├── kafka/                 # Kafka 生产者
│   │   └── producer.rs
│   ├── redis/                 # Redis 路由
│   │   └── router.rs
│   └── http/                  # HTTP 接口
│       ├── routes.rs
│       └── handlers.rs
├── migrations/                # 数据库迁移
│   └── 001_create_iot_protocol.sql
├── config.example.toml        # 配置示例
├── README.md                  # 使用说明
├── STRUCTURE.md               # 结构详解
└── Cargo.toml
```

### 技术栈

**iot-codec 核心库：**
- `tokio` - 异步运行时
- `serde` / `serde_json` - 序列化
- `schemars` - JSON Schema 生成
- `bytes` - 字节操作
- `crc` - 校验算法

**iot-server 应用：**
- `tokio` / `tokio-util` - 异步运行时和工具
- `axum` - HTTP 框架
- `sqlx` - MySQL 客户端
- `redis` - Redis 客户端
- `rumqttc` - MQTT 客户端
- `rdkafka` - Kafka 客户端（Windows 环境需特殊处理）
- `config` - 配置管理
- `tracing` - 日志
- `metrics` - 指标

### 核心特性

1. **配置驱动**：协议格式存储在 MySQL，支持热修改（重启生效）
2. **通用解析引擎**：支持大小端、TLV、位域、时间、BCD、switch、repeat 等复杂结构
3. **多传输层**：TCP 私有协议 + MQTT
4. **自动应答**：协议级确认帧自动回复
5. **多实例部署**：Redis 路由 + 实例间 HTTP 转发
6. **业务分离**：纯接入层，无业务逻辑

### 数据流

**上行：** 设备 → iot-server（解析） → Kafka → 下游业务服务  
**下行：** 下游服务 → iot-server（编码） → 设备

### 当前状态

✅ 项目结构完整  
✅ 所有模块骨架就绪  
✅ 编译通过（仅有未使用的警告）  
✅ 数据库 migration 准备好  
✅ 配置文件示例完成  
✅ 文档完善（README + STRUCTURE）  

### 下一步工作

按优先级：

1. **实现 iot-codec 核心功能**（最优先）
   - [ ] 分帧器（StartLength / Delimited / Fixed）
   - [ ] 解码器（字段树解释器）
   - [ ] 编码器（模板驱动）
   - [ ] 校验和算法
   - [ ] 单元测试（大华协议示例）

2. **实现 iot-server IO 层**
   - [ ] TCP 连接完整流程
   - [ ] MQTT 客户端集成
   - [ ] Kafka 生产者（解决 Windows 编译问题）
   - [ ] Redis 路由完善
   - [ ] HTTP 接口实现

3. **测试与部署**
   - [ ] 集成测试（docker-compose）
   - [ ] 性能测试
   - [ ] 部署文档

## 构建与运行

```bash
# 检查所有项目
cargo check --workspace

# 构建所有项目
cargo build --workspace --release

# 运行 iot-server
cd apps/iot-server
cargo run

# 运行测试
cargo test --workspace
```

## 参考文档

- **iot-server 设计文档**：`apps/docs/文档/2026-12-17-iot-server-design.md`
- **iot-server 结构说明**：`apps/iot-server/STRUCTURE.md`
- **iot-server 使用说明**：`apps/iot-server/README.md`
