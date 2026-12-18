# iot-server 项目结构

## 目录结构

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
└── README.md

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

## 模块职责

### crates/iot-codec（核心库）

**完全无 IO，纯数据转换**

- `definition`：协议定义的完整数据结构（对应 MySQL definition 字段）
  - TransportConfig、FramingConfig、FieldDefinition、ReplyTemplate 等
  - 使用 schemars 生成 JSON Schema
  
- `framing`：分帧器，从字节流切分完整帧
  - StartLength 模式（大华、GB26875）
  - Delimited 模式（JT808，支持转义）
  - Fixed 模式（固定长度）
  
- `decoder`：通用解码器，字段树解释器
  - 递归解析字段树
  - 支持所有字段类型（基础类型、组合类型、TLV）
  - 引用解析（ref）
  - 降级处理（遇错输出 raw + warning）
  
- `encoder`：通用编码器，模板驱动
  - 对称于解码器，同一字段树
  - 值来源：$req、$conn、$body、$now、$auto
  - 自动计算长度、校验和
  
- `checksum`：校验和计算（sum8、xor8、crc16、crc32）

### apps/iot-server（IO 层）

#### config
- 加载 TOML 配置 + 环境变量覆盖
- MySQL、Kafka、Redis、MQTT 连接信息

#### protocol
- `loader`：从 MySQL iot_protocol 表加载 enabled 协议
- `registry`：编译协议定义，缓存 Decoder/Encoder

#### tcp
- `listener`：为每个 TCP 协议启动监听器
- `connection`：每个连接一个 task
  - Framed<TcpStream, ProtocolFramer> 分帧
  - 校验 → 解码 → 提取身份 → 绑定路由 → 去重 → 自动确认 → Kafka
- `registry`：本地连接表（conn_id → ConnectionInfo）

#### mqtt
- `client`：MQTT 客户端，共享订阅
  - 接收上行：$share/{group}/{topic}
  - 发送下行：直接 publish

#### kafka
- `producer`：发送上行消息到 Kafka
  - topic = iot.up.{protocol}
  - key = device_id
  - payload = 信封 JSON（msg_id、data、warnings...）

#### redis
- `router`：连接路由
  - register：写 iot:conn:{protocol}:{device_id} + TTL
  - lookup：查路由
  - unregister：Lua 脚本比较 conn_id 后删除

#### http
- `/api/v1/send`：下行接口（下游 → 设备）
  - 查 Redis 路由
  - 本机：编码 + 发送
  - 他机：HTTP 转发
  - MQTT：直接 publish
  
- `/api/v1/debug/*`：调试接口（Web 配置项目）
  - validate：校验协议定义
  - decode：解码测试
  - encode：编码测试
  
- `/api/v1/schema`：导出 JSON Schema
- `/internal/v1/send`：实例间内部转发
- `/health`、`/metrics`：健康检查、Prometheus 指标

## 数据流

### 上行（设备 → 下游）

```
TCP设备 ─┐
         ├→ iot-server ─→ 分帧 ─→ 校验 ─→ 解码 ─→ 去重 ─→ Kafka ─→ 下游
MQTT设备─┘       │                 │
                 ↓                 ↓
              自动确认        Redis（绑定路由）
```

### 下行（下游 → 设备）

```
下游 ─→ HTTP /api/v1/send ─→ Redis查路由 ─┬→ 本机：编码 ─→ TCP连接
                                         ├→ 他机：转发 /internal/v1/send
                                         └→ MQTT：publish
```

## 配置驱动的核心

协议格式完全由 MySQL `iot_protocol.definition` 字段描述：

1. Web 配置项目负责：编辑、校验、保存协议定义
2. iot-server 启动时加载：parse JSON → 编译成 Decoder/Encoder
3. 新增协议：只改数据库，重启 iot-server
4. 协议升级：改定义 JSON，重启 iot-server

**无需修改代码、无需发版**

## 下一步

1. 实现 `iot-codec` 核心功能：
   - 分帧器（三种模式）
   - 解码器（字段树解释器）
   - 编码器（模板驱动）
   - 校验和

2. 实现 `iot-server` IO 层：
   - TCP 连接处理完整流程
   - MQTT 客户端集成
   - Kafka 生产者（处理 Windows 编译）
   - Redis 路由完善
   - HTTP 接口实现

3. 测试：
   - 单元测试（iot-codec，大华协议示例）
   - 集成测试（docker-compose + 模拟设备）
