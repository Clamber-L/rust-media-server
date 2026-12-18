# iot-server

配置驱动的物联网设备接入服务器。

## 功能特性

- **多传输层支持**：TCP 私有协议 + MQTT
- **配置驱动解析**：协议格式存储在 MySQL，无需修改代码即可支持新协议
- **通用编解码引擎**：支持大小端、TLV、位域、时间、BCD 等复杂结构
- **自动应答**：协议级确认帧自动回复
- **多实例部署**：Redis 路由 + 实例间转发
- **业务分离**：纯接入层，无业务逻辑

## 架构

```
设备 (TCP/MQTT) → iot-server (解析) → Kafka → 下游业务服务
                       ↓
                    Redis (连接路由)
```

## 依赖

- **MySQL**：协议配置存储
- **Kafka**：上行数据流
- **Redis**：连接路由（多实例）
- **EMQX**：MQTT Broker（外置）

## 快速开始

### 1. 准备环境

```bash
# 启动依赖服务（使用 docker-compose）
docker-compose up -d mysql kafka redis emqx
```

### 2. 配置

```bash
cp config.example.toml config.toml
# 编辑 config.toml，填入实际连接信息
```

### 3. 初始化数据库

```bash
# 执行 migration
mysql -h localhost -u root -p iot_server < migrations/001_create_iot_protocol.sql
```

### 4. 运行

```bash
cargo run --bin iot-server
```

## 配置协议

协议定义存储在 `iot_protocol` 表的 `definition` 字段（JSON 格式）。

示例（大华消防协议）见设计文档 §6.8。

## HTTP 接口

### 下行接口（对下游服务）

```bash
POST /api/v1/send
Authorization: Bearer <api_token>
{
  "protocol": "dahua_fire_v104",
  "device_id": "000123456789",
  "reply": "ack",
  "body": {"seq": 1234}
}
```

### 调试接口（供 Web 配置项目）

```bash
# 校验协议定义
POST /api/v1/debug/validate
{"definition": {...}}

# 解码测试
POST /api/v1/debug/decode
{"protocol": "dahua_fire_v104", "hex": "4040..."}

# 编码测试
POST /api/v1/debug/encode
{"protocol": "dahua_fire_v104", "reply": "ack", "body": {...}}

# 获取 JSON Schema
GET /api/v1/schema
```

## 开发

### 代码组织

- `crates/iot-codec`：纯库，协议编解码核心
- `apps/iot-server`：IO 层，TCP/MQTT/Kafka/Redis/HTTP

### 运行测试

```bash
# 单元测试
cargo test -p iot-codec

# 集成测试（需要 docker-compose）
cargo test -p iot-server
```

## 参考

- 设计文档：`apps/docs/文档/2026-12-17-iot-server-design.md`
- 大华消防协议：`apps/docs/协议/`
