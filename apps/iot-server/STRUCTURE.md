# iot-server 项目完整文档

## 目录

- [1. 项目概述](#1-项目概述)
- [2. 目录结构](#2-目录结构)
- [3. 模块职责](#3-模块职责)
- [4. 核心特性](#4-核心特性)
- [5. 数据流](#5-数据流)
- [6. 快速开始](#6-快速开始)
- [7. HTTP 接口](#7-http-接口)
- [8. 开发指南](#8-开发指南)
- [9. 参考文档](#9-参考文档)

---

## 1. 项目概述

**iot-server** 是一个配置驱动的物联网设备接入服务器，核心特点是将协议格式存储在数据库中，实现无需修改代码即可支持新协议。

### 核心特性

- **配置驱动** - 协议格式存在 MySQL，新增协议只改配置
- **通用解析引擎** - 支持大小端、TLV、位域、时间、BCD、switch、repeat
- **多传输层** - TCP 私有协议 + MQTT
- **自动应答** - 协议级确认帧自动回复
- **多实例部署** - Redis 路由 + 实例间转发
- **业务分离** - 纯接入层，无业务逻辑

### 依赖服务

- **MySQL** - 协议配置存储
- **Kafka** - 上行数据流
- **Redis** - 连接路由（多实例）
- **EMQX** - MQTT Broker（外置，可选）

---

## 2. 目录结构

```
apps/iot-server/
├── src/
│   ├── main.rs              # 入口，启动流程
│   ├── config.rs            # 配置加载（TOML + 环境变量）
│   ├── protocol/            # 协议管理
│   │   ├── mod.rs
│   │   ├── loader.rs        # 从 MySQL 加载协议定义
│   │   └── registry.rs      # 协议注册表（运行时缓存）
│   ├── tcp/                 # TCP 私有协议
│   │   ├── mod.rs
│   │   ├── listener.rs      # TCP 监听器
│   │   ├── connection.rs    # 连接处理（分帧、解码、确认、上报）
│   │   └── registry.rs      # 本地连接注册表
│   ├── mqtt/                # MQTT 接入
│   │   ├── mod.rs
│   │   └── client.rs        # MQTT 客户端（rumqttc）
│   ├── kafka/               # Kafka 上行
│   │   ├── mod.rs
│   │   └── producer.rs      # Kafka 生产者
│   ├── redis/               # Redis 路由
│   │   ├── mod.rs
│   │   └── router.rs        # 连接路由（注册、查询、解绑）
│   └── http/                # HTTP 接口
│       ├── mod.rs
│       ├── routes.rs        # 路由定义
│       └── handlers.rs      # 处理器（下行、调试、内部转发）
├── migrations/              # 数据库 migration
│   └── 001_create_iot_protocol.sql
├── config.example.toml      # 配置示例
├── Cargo.toml
└── STRUCTURE.md             # 本文档

crates/iot-codec/            # 核心编解码库（纯库，无 IO）
├── src/
│   ├── lib.rs
│   ├── definition.rs        # 协议定义数据结构（所有配置类型）
│   ├── framing.rs           # 分帧器（起止符、长度字段、转义）
│   ├── decoder.rs           # 解码器（字段树解释器）
│   ├── encoder.rs           # 编码器（模板驱动）
│   ├── checksum.rs          # 校验和计算
│   └── error.rs             # 错误类型
└── Cargo.toml
```

---

## 3. 模块职责

### crates/iot-codec（核心库）

**完全无 IO，纯数据转换**

#### definition.rs
协议定义的完整数据结构（对应 MySQL definition 字段）
- TransportConfig、FramingConfig、FieldDefinition、ReplyTemplate 等
- 使用 schemars 生成 JSON Schema

#### framing.rs
分帧器，从字节流切分完整帧
- **StartLength** 模式（大华、GB26875）：起始符 + 长度字段 + 结束符校验
- **Delimited** 模式（JT808）：起止符分隔，支持转义
- **Fixed** 模式：固定长度帧

分帧器行为：
- 在缓冲中查找起始符，之前的垃圾字节丢弃（计数 + 日志）
- 长度不足时等待更多数据（半包）
- 长度超限或结束符不匹配：丢弃当前起始符，从下一字节重新查找（重同步）

#### decoder.rs
通用解码器，字段树解释器
- 递归解析字段树
- 支持所有字段类型
  - **基础类型**：u8/u16/u32/u64, i8/i16/i32/i64, f32/f64, bytes, ascii, bcd, datetime, bits
  - **组合类型**：struct, repeat, switch, tlv
- 引用解析（ref）：按名字在当前作用域及外层作用域查找已解析字段
- 数值后处理：scale（乘系数）、offset、enum（映射）
- 降级处理：遇错输出 raw + warning，不中断整帧解析

#### encoder.rs
通用编码器，模板驱动
- 对称于解码器，同一字段树
- 值来源：
  - `$req.*` - 触发这次回复的上行帧中的字段
  - `$conn.*` - 该连接最近一帧上行的解码结果
  - `$body.*` - 下游 HTTP 请求中提交的参数
  - `$now` - 当前时间（按字段的 datetime 布局编码）
  - `$auto.len()` - 某字段编码后的字节长度
  - `$auto.seq` - 本连接的下行流水号计数器
- 自动计算长度、校验和

#### checksum.rs
校验和计算（sum8、xor8、crc16_modbus、crc16_ccitt、crc32）

---

### apps/iot-server（IO 层）

#### config.rs
- 加载 TOML 配置 + 环境变量覆盖（`IOT__` 前缀）
- MySQL、Kafka、Redis、MQTT 连接信息

#### protocol/
- **loader.rs** - 从 MySQL `iot_protocol` 表加载 enabled 协议
- **registry.rs** - 编译协议定义，缓存 Decoder/Encoder

#### tcp/
- **listener.rs** - 为每个 TCP 协议启动监听器
- **connection.rs** - 每个连接一个 task
  - `Framed<TcpStream, ProtocolFramer>` 分帧
  - 校验 → 解码 → 提取身份 → 绑定路由 → 去重 → 自动确认 → Kafka
- **registry.rs** - 本地连接表（conn_id → ConnectionInfo）

#### mqtt/
- **client.rs** - MQTT 客户端，共享订阅
  - 接收上行：`$share/{group}/{topic}`
  - 发送下行：直接 publish

#### kafka/
- **producer.rs** - 发送上行消息到 Kafka
  - topic = `iot.up.{protocol}`
  - key = `device_id`
  - payload = 信封 JSON（msg_id、data、warnings...）

#### redis/
- **router.rs** - 连接路由
  - `register` - 写 `iot:conn:{protocol}:{device_id}` + TTL
  - `lookup` - 查路由
  - `unregister` - Lua 脚本比较 conn_id 后删除

#### http/
- **routes.rs** / **handlers.rs** - HTTP 接口
  - `/api/v1/send` - 下行接口（下游 → 设备）
  - `/api/v1/debug/*` - 调试接口（Web 配置项目）
  - `/internal/v1/send` - 实例间内部转发
  - `/health`、`/metrics` - 健康检查、Prometheus 指标

---

## 4. 核心特性详解

### 配置驱动的核心

协议格式完全由 MySQL `iot_protocol.definition` 字段描述：

1. **Web 配置项目**负责：编辑、校验、保存协议定义
2. **iot-server** 启动时加载：parse JSON → 编译成 Decoder/Encoder
3. **新增协议**：只改数据库，重启 iot-server
4. **协议升级**：改定义 JSON，重启 iot-server

**无需修改代码、无需发版**

### 多实例部署

- **Redis 路由**：每个连接绑定到 `iot:conn:{protocol}:{device_id}`，记录所在实例
- **实例间转发**：下行请求查 Redis，如果不在本机则 HTTP 转发到目标实例
- **MQTT 无需路由**：共享订阅自动分摊上行，下行任何实例都可直接 publish

### 去重机制（TCP）

- 每个连接维护最近 64 个已处理 `seq`（60 秒窗口）
- `ack: auto` 的帧：重复仍回复确认，但不再发 Kafka
- `ack: downstream` 的帧：重复照样发 Kafka，标记 `duplicate: true`
- 设备断线重连到其他实例时的重复由下游按 `(protocol, device_id, seq)` 幂等

---

## 5. 数据流

### 上行（设备 → 下游）

```
TCP设备 ─┐
         ├→ iot-server ─→ 分帧 ─→ 校验 ─→ 解码 ─→ 去重 ─→ Kafka ─→ 下游
MQTT设备─┘       │                 │
                 ↓                 ↓
              自动确认        Redis（绑定路由）
```

**详细流程（TCP）：**
1. 分帧器从字节流切分完整帧
2. 校验和验证（失败则丢弃不应答，记日志，进 `iot.error`）
3. 解码（遇错降级为 raw + warning）
4. 提取 `device_id` / `seq`
5. 绑定连接到 Redis（写路由 + TTL）
6. 去重（查最近 64 个 seq）
7. 按规则决定是否自动确认
8. **先发 Kafka（等确认）再发自动确认帧**（保证"设备收到确认"意味着"数据已进 Kafka"）

### 下行（下游 → 设备）

```
下游 ─→ HTTP /api/v1/send ─→ Redis查路由 ─┬→ 本机：编码 ─→ TCP连接
                                         ├→ 他机：转发 /internal/v1/send
                                         └→ MQTT：publish
```

**详细流程：**
1. 下游调用 `/api/v1/send`（任意实例，负载均衡）
2. 查 Redis 路由
   - 无记录 → 返回 `offline`
   - 本机 → 编码 + 发送
   - 他机 → HTTP 转发（带 `X-Iot-Forwarded: 1` 头）
   - MQTT → 直接 publish
3. 编码时从"最近帧缓存"按 `seq` 取原帧（`$req.*`）
4. 返回 `sent`（包含 seq、bytes）或 `offline`

---

## 6. 快速开始

### 前置条件

- Rust 1.75+
- MySQL 8.0+
- Redis 6.0+
- Kafka 2.8+
- EMQX 5.0+（可选，用于 MQTT）

### 1. 启动依赖服务（Docker Compose）

创建 `docker-compose.yml`：

```yaml
version: '3.8'

services:
  mysql:
    image: mysql:8.0
    environment:
      MYSQL_ROOT_PASSWORD: root123
      MYSQL_DATABASE: iot_server
    ports:
      - "3306:3306"
    volumes:
      - mysql_data:/var/lib/mysql

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"

  zookeeper:
    image: confluentinc/cp-zookeeper:7.5.0
    environment:
      ZOOKEEPER_CLIENT_PORT: 2181

  kafka:
    image: confluentinc/cp-kafka:7.5.0
    depends_on:
      - zookeeper
    ports:
      - "9092:9092"
    environment:
      KAFKA_BROKER_ID: 1
      KAFKA_ZOOKEEPER_CONNECT: zookeeper:2181
      KAFKA_ADVERTISED_LISTENERS: PLAINTEXT://localhost:9092
      KAFKA_OFFSETS_TOPIC_REPLICATION_FACTOR: 1

  emqx:
    image: emqx/emqx:5.3.0
    ports:
      - "1883:1883"      # MQTT
      - "18083:18083"    # Dashboard
    environment:
      EMQX_NAME: emqx
      EMQX_HOST: 127.0.0.1

volumes:
  mysql_data:
```

启动：

```bash
docker-compose up -d
```

### 2. 初始化数据库

```bash
mysql -h 127.0.0.1 -u root -proot123 iot_server < migrations/001_create_iot_protocol.sql
```

### 3. 配置 iot-server

```bash
cp config.example.toml config.toml
```

编辑 `config.toml`：

```toml
instance_id = "iot-1"
http_bind = "0.0.0.0:8080"
advertise_addr = "127.0.0.1:8080"
api_token = "test-api-token"
internal_token = "test-internal-token"

[mysql]
url = "mysql://root:root123@localhost:3306/iot_server"

[kafka]
brokers = "localhost:9092"

[redis]
url = "redis://localhost:6379"

[mqtt]
host = "localhost"
port = 1883
username = "admin"
password = "public"
```

### 4. 插入测试协议

```sql
INSERT INTO iot_protocol (code, name, transport, enabled, definition) VALUES (
  'test_simple',
  '测试协议-简单固定长度',
  'tcp',
  1,
  '{
    "transport": {
      "type": "tcp",
      "port": 9001,
      "framing": {
        "mode": "fixed",
        "length": 32,
        "max_frame_len": 32
      },
      "idle_timeout_secs": 300
    },
    "frame": [
      {"name": "device_id", "type": "ascii", "len": 12, "trim": true},
      {"name": "seq", "type": "u16", "endian": "big"},
      {"name": "cmd", "type": "u8"},
      {"name": "data", "type": "bytes", "len": 16},
      {"type": "skip", "len": 1}
    ],
    "identity": {
      "device_id": "device_id",
      "seq": "seq"
    },
    "kafka_topic": "iot.up.test_simple",
    "replies": {},
    "rules": []
  }'
);
```

### 5. 运行

```bash
cargo run --bin iot-server
```

或编译后运行：

```bash
cargo build --release
./target/release/iot-server
```

### 6. 测试

**测试 TCP 连接：**

```bash
# 发送 32 字节的测试数据
echo -n "DEVICE001234\x00\x01\x02XXXXXXXXXXXXXXXX\x00" | nc localhost 9001
```

**健康检查：**

```bash
curl http://localhost:8080/health
```

**查看 Kafka 消息：**

```bash
# 使用 kafkacat（kcat）
kcat -b localhost:9092 -t iot.up.test_simple -C
```

---

## 7. HTTP 接口

### 下行接口（对下游服务）

**POST /api/v1/send**

发送指令或回执给设备。

```bash
curl -X POST http://localhost:8080/api/v1/send \
  -H "Authorization: Bearer <api_token>" \
  -H "Content-Type: application/json" \
  -d '{
    "protocol": "dahua_fire_v104",
    "device_id": "000123456789",
    "reply": "ack",
    "body": {"seq": 1234}
  }'
```

**响应：**

```json
// 成功
{
  "status": "sent",
  "instance_id": "iot-2",
  "seq": 1234,
  "bytes": "4040...2323"
}

// 设备离线
{
  "status": "offline"
}

// 编码失败
{
  "status": "encode_error",
  "error": "app_len: ..."
}
```

### 调试接口（供 Web 配置项目）

**POST /api/v1/debug/validate**

校验协议定义。

```bash
curl -X POST http://localhost:8080/api/v1/debug/validate \
  -H "Content-Type: application/json" \
  -d '{"definition": {...}}'
```

**POST /api/v1/debug/decode**

解码测试，返回解码结果 + 字段明细。

```bash
curl -X POST http://localhost:8080/api/v1/debug/decode \
  -H "Content-Type: application/json" \
  -d '{
    "protocol": "dahua_fire_v104",
    "hex": "4040..."
  }'
```

**POST /api/v1/debug/encode**

编码测试，返回 hex。

```bash
curl -X POST http://localhost:8080/api/v1/debug/encode \
  -H "Content-Type: application/json" \
  -d '{
    "protocol": "dahua_fire_v104",
    "reply": "ack",
    "body": {...}
  }'
```

**GET /api/v1/schema**

获取协议定义的 JSON Schema（供 Web 项目做表单与校验）。

```bash
curl http://localhost:8080/api/v1/schema
```

### 内部接口

**POST /internal/v1/send**

实例间转发（由 iot-server 自动调用，外部不直接使用）。

---

## 8. 开发指南

### 代码组织

- **crates/iot-codec** - 纯库，协议编解码核心（无 IO）
- **apps/iot-server** - IO 层，TCP/MQTT/Kafka/Redis/HTTP

### 运行测试

```bash
# 单元测试
cargo test -p iot-codec

# 集成测试（需要 docker-compose）
cargo test -p iot-server

# 检查编译
cargo check --workspace

# 构建 release
cargo build --release --bin iot-server
```

### 日志配置

```bash
# 设置日志级别
export RUST_LOG=iot_server=debug,iot_codec=debug

# 运行
cargo run --bin iot-server
```

### 开发优先级

**P0（必须）：**
1. 实现 iot-codec 核心功能（分帧、解码、编码）
2. 实现 TCP 连接完整流程
3. Kafka 生产者（解决 Windows 编译问题）
4. Redis 路由完善
5. HTTP 接口实现
6. 主流程集成

**P1（重要）：**
- MQTT 接入
- 可观测性（日志、指标）
- 测试（单元测试、集成测试）

**P2（可选）：**
- 性能优化
- 部署文档
- Windows Kafka 支持

### 故障排查

**端口被占用：**

```bash
# Windows
netstat -ano | findstr :8080

# Linux/macOS
lsof -i :8080
```

**MySQL 连接失败：**
- 检查 MySQL 是否启动：`docker ps`
- 验证连接字符串
- 确认数据库存在：`SHOW DATABASES;`

**Kafka 连接失败：**
- 检查 Kafka 和 Zookeeper 是否正常
- 验证 brokers 地址

**Redis 连接失败：**

```bash
redis-cli ping
```

---

## 9. 参考文档

### 内部文档

- **设计文档**：`apps/docs/文档/2026-12-17-iot-server-design.md` - 完整的系统设计，包括架构、协议配置模型、数据流、技术选型
- **协议规范**：`apps/docs/协议/` - GB/T 26875.3-2011、大华消防协议 v1.04

### 技术栈

- [Tokio](https://tokio.rs/) - 异步运行时
- [Axum](https://github.com/tokio-rs/axum) - HTTP 框架
- [SQLx](https://github.com/launchbadge/sqlx) - MySQL 客户端
- [Redis](https://github.com/redis-rs/redis-rs) - Redis 客户端
- [rumqttc](https://github.com/bytebeamio/rumqtt) - MQTT 客户端
- [rdkafka](https://github.com/fede1024/rust-rdkafka) - Kafka 客户端

### 相关协议

- **大华消防协议 v1.04** - 特征：
  - 帧：`@@` + 控制单元 25B + 应用数据单元（≤512B）+ 校验和 1B + `##`
  - 大小端混用：流水号/长度为小端，源/目的地址为大端
  - 通用数据帧（0x87）的信息体中有嵌套 TLV
  - 确认帧：命令字 0x03，回带原业务流水号

- **GB/T 26875.3-2011** - 消防物联网协议国标

---

## 附录

### Kafka 消息格式（上行）

```json
{
  "msg_id": "01J...ULID",
  "protocol": "dahua_fire_v104",
  "transport": "tcp",
  "device_id": "000123456789",
  "seq": 1234,
  "instance_id": "iot-1",
  "conn_id": "c-8f3a...",
  "received_at": "2026-12-17T10:00:00.123Z",
  "ack_mode": "auto",            // auto | downstream | none
  "duplicate": false,
  "raw": "4040....2323",         // 整帧 hex
  "data": { ... },               // 解码后的字段树
  "warnings": ["..."]
}
```

### 其他 Topic

- **iot.error** - 分帧/校验失败的帧（含 raw、原因、连接信息）
- **iot.event** - 设备上下线事件

```json
{
  "type": "online",  // online | offline
  "protocol": "dahua_fire_v104",
  "device_id": "000123456789",
  "instance_id": "iot-1",
  "conn_id": "c-8f3a...",
  "at": "2026-12-17T10:00:00.123Z",
  "reason": "idle_timeout"  // offline 时有
}
```

### 配置示例（大华协议）

完整示例见设计文档 §6.8，包含：
- 分帧配置（StartLength 模式）
- 校验和配置（sum8）
- 复杂字段树（大小端混用、switch、repeat、嵌套 TLV）
- 应答模板（确认帧）
- 应答规则

---

**最后更新：** 2026-12-18
