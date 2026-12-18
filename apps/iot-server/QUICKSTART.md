# iot-server 快速启动指南

## 前置条件

- Rust 1.75+
- MySQL 8.0+
- Redis 6.0+
- Kafka 2.8+
- EMQX 5.0+（可选，用于 MQTT 接入）

## 1. 准备依赖服务

### 使用 Docker Compose（推荐）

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

## 2. 初始化数据库

```bash
mysql -h 127.0.0.1 -u root -proot123 iot_server < migrations/001_create_iot_protocol.sql
```

## 3. 配置 iot-server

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

## 4. 插入测试协议

创建一个简单的测试协议（固定长度帧）：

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

## 5. 运行 iot-server

```bash
cargo run --bin iot-server
```

或编译后运行：

```bash
cargo build --release
./target/release/iot-server
```

## 6. 测试

### 测试 TCP 连接

使用 `nc` 或 `telnet` 连接测试端口：

```bash
# 发送 32 字节的测试数据
echo -n "DEVICE001234\x00\x01\x02XXXXXXXXXXXXXXXX\x00" | nc localhost 9001
```

### 测试 HTTP 接口

**健康检查：**

```bash
curl http://localhost:8080/health
```

**下行接口（需要有活跃连接）：**

```bash
curl -X POST http://localhost:8080/api/v1/send \
  -H "Authorization: Bearer test-api-token" \
  -H "Content-Type: application/json" \
  -d '{
    "protocol": "test_simple",
    "device_id": "DEVICE001234",
    "reply": "ack",
    "body": {"seq": 1}
  }'
```

**调试接口 - 校验定义：**

```bash
curl -X POST http://localhost:8080/api/v1/debug/validate \
  -H "Content-Type: application/json" \
  -d '{"definition": {...}}'
```

## 7. 查看 Kafka 消息

```bash
# 安装 kafkacat（kcat）
# macOS: brew install kcat
# Ubuntu: apt-get install kafkacat

# 消费上行消息
kcat -b localhost:9092 -t iot.up.test_simple -C
```

## 8. 查看日志

iot-server 使用结构化日志（JSON 格式）：

```bash
# 设置日志级别
export RUST_LOG=iot_server=debug,iot_codec=debug

# 运行
cargo run --bin iot-server
```

## 故障排查

### 端口被占用

```bash
# 查看端口占用
netstat -ano | findstr :8080   # Windows
lsof -i :8080                  # Linux/macOS
```

### MySQL 连接失败

检查：
1. MySQL 是否启动：`docker ps`
2. 连接字符串是否正确
3. 数据库是否存在：`SHOW DATABASES;`

### Kafka 连接失败

检查：
1. Kafka 是否启动：`docker ps`
2. Zookeeper 是否正常
3. Topic 是否自动创建

### Redis 连接失败

```bash
# 测试 Redis 连接
redis-cli ping
```

## 下一步

1. 参考设计文档配置大华消防协议
2. 开发 Web 配置管理界面
3. 实现下游业务服务
4. 配置监控和告警

## 参考

- 完整设计文档：`apps/docs/文档/2026-12-17-iot-server-design.md`
- 项目结构说明：`STRUCTURE.md`
- API 文档：`README.md`
