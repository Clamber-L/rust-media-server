# iot-server 启动指南

## 前置条件

确保以下服务已运行：

- ✅ MySQL 8.0+ (端口 3306)
- ✅ Redis 6.0+ (端口 6379)
- ✅ Kafka 2.8+ (端口 9092)
- ✅ EMQX 5.0+ (端口 1883，可选)

## 快速启动

### 1. 启动依赖服务

使用 Docker Compose（推荐）：

```bash
# 在项目根目录创建 docker-compose.yml（内容见下方）
docker-compose up -d

# 检查服务状态
docker-compose ps
```

<details>
<summary>docker-compose.yml 完整内容</summary>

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
      - "1883:1883"
      - "18083:18083"
    environment:
      EMQX_NAME: emqx
      EMQX_HOST: 127.0.0.1

volumes:
  mysql_data:
```

</details>

### 2. 初始化数据库

```bash
# 执行 migration
mysql -h 127.0.0.1 -u root -proot123 iot_server < migrations/001_create_iot_protocol.sql

# 插入测试协议（可选）
mysql -h 127.0.0.1 -u root -proot123 iot_server < migrations/test_protocol.sql
```

### 3. 配置 iot-server

```bash
cd apps/iot-server

# 复制配置模板
cp config.example.toml config.toml

# 编辑配置（如需修改默认值）
# nano config.toml  # Linux/macOS
# notepad config.toml  # Windows
```

### 4. 启动服务

**方式 1：使用脚本（推荐）**

```bash
# Linux/macOS
chmod +x run.sh
./run.sh

# Windows
run.bat
```

**方式 2：直接运行**

```bash
# 开发模式（带调试信息）
RUST_LOG=iot_server=debug cargo run --bin iot-server

# 生产模式
cargo run --bin iot-server --release
```

## 启动流程说明

iot-server 启动时会执行以下步骤：

```
🚀 Starting iot-server...
📋 Loading configuration...
✓ Configuration loaded (instance_id: iot-1)

🗄️  Connecting to MySQL...
✓ MySQL connected

📦 Loading protocol definitions...
✓ Loaded 2 protocol(s)

🔧 Compiling protocols...
  ✓ Registered protocol: dahua_fire_v104
  ✓ Registered protocol: test_simple
✓ Compiled 2 protocol(s)

💾 Connecting to Redis...
✓ Redis connected

📨 Initializing Kafka producer...
✓ Kafka producer initialized

🌐 Starting HTTP server on 0.0.0.0:8080...
✓ HTTP server listening on 0.0.0.0:8080

🔌 Starting TCP listeners...
  → Protocol dahua_fire_v104 on port 9001
  → Protocol test_simple on port 9002
✓ Started 2 TCP listener(s)

✅ iot-server started successfully!
   Instance ID: iot-1
   HTTP API: http://0.0.0.0:8080

Press Ctrl+C to shutdown...
```

## 验证启动

### 1. 检查健康状态

```bash
curl http://localhost:8080/health
# 预期输出: OK
```

### 2. 查看日志

观察终端输出，确保没有错误信息。

### 3. 测试 TCP 连接（如有测试协议）

```bash
# 发送测试数据
echo -n "DEVICE001234\x00\x01\x02XXXXXXXXXXXXXXXX\x00" | nc localhost 9002
```

### 4. 查看 Kafka 消息

```bash
# 安装 kafkacat（kcat）
# macOS: brew install kcat
# Ubuntu: apt-get install kafkacat
# Windows: 从 https://github.com/edenhill/kcat 下载

# 消费测试协议的上行消息
kcat -b localhost:9092 -t iot.up.test_simple -C
```

## 常见问题

### 问题 1: 配置文件未找到

```
❌ Failed to load config: ...
```

**解决：**

```bash
cp config.example.toml config.toml
```

### 问题 2: MySQL 连接失败

```
❌ Failed to connect to MySQL
```

**检查：**

```bash
# 确认 MySQL 是否运行
docker ps | grep mysql

# 测试连接
mysql -h 127.0.0.1 -u root -proot123 -e "SELECT 1"

# 检查配置文件中的连接字符串
```

### 问题 3: 端口已被占用

```
❌ Address already in use (os error 48)
```

**检查端口占用：**

```bash
# Linux/macOS
lsof -i :8080
lsof -i :9001

# Windows
netstat -ano | findstr :8080
netstat -ano | findstr :9001
```

**修改配置：**

编辑 `config.toml`，更改 `http_bind` 或协议端口。

### 问题 4: Redis 连接失败

```bash
# 测试 Redis
redis-cli ping
# 预期输出: PONG
```

### 问题 5: Kafka 连接失败

```bash
# 检查 Kafka
docker logs <kafka-container-id>

# 验证 Kafka 可访问
kcat -b localhost:9092 -L
```

### 问题 6: 协议加载失败

```
✗ Failed to register protocol xxx: ...
```

**原因：** 协议定义 JSON 格式错误

**检查：**

```sql
-- 查看协议定义
SELECT code, enabled FROM iot_protocol;

-- 验证 JSON
SELECT JSON_VALID(definition) FROM iot_protocol WHERE code = 'xxx';
```

## 停止服务

按 `Ctrl+C`，服务会优雅退出：

```
🛑 Received shutdown signal
Shutting down gracefully...
✓ MySQL connections closed
👋 Goodbye!
```

## 日志级别

通过环境变量 `RUST_LOG` 控制：

```bash
# 仅显示重要信息
RUST_LOG=iot_server=info cargo run

# 显示详细调试信息
RUST_LOG=iot_server=debug,iot_codec=debug cargo run

# 显示所有模块
RUST_LOG=debug cargo run
```

## 生产部署建议

### 1. 编译 release 版本

```bash
cargo build --release --bin iot-server
```

二进制文件位于：`target/release/iot-server`

### 2. 使用 systemd（Linux）

创建 `/etc/systemd/system/iot-server.service`：

```ini
[Unit]
Description=IoT Device Access Server
After=network.target mysql.service redis.service

[Service]
Type=simple
User=iot
WorkingDirectory=/opt/iot-server
Environment="RUST_LOG=iot_server=info"
ExecStart=/opt/iot-server/iot-server
Restart=on-failure

[Install]
WantedBy=multi-user.target
```

启动：

```bash
sudo systemctl daemon-reload
sudo systemctl enable iot-server
sudo systemctl start iot-server
sudo systemctl status iot-server
```

### 3. 使用 Docker

```dockerfile
FROM rust:1.75 as builder
WORKDIR /app
COPY . .
RUN cargo build --release --bin iot-server

FROM debian:bookworm-slim
RUN apt-get update && apt-get install -y libssl3 ca-certificates
COPY --from=builder /app/target/release/iot-server /usr/local/bin/
COPY --from=builder /app/apps/iot-server/config.toml /etc/iot-server/

WORKDIR /etc/iot-server
CMD ["iot-server"]
```

### 4. 多实例部署

每个实例使用不同的 `instance_id` 和 `advertise_addr`：

```toml
# 实例 1
instance_id = "iot-1"
advertise_addr = "10.0.0.11:8080"

# 实例 2
instance_id = "iot-2"
advertise_addr = "10.0.0.12:8080"
```

在负载均衡器（如 Nginx）前配置：

```nginx
upstream iot_servers {
    server 10.0.0.11:8080;
    server 10.0.0.12:8080;
}

server {
    listen 80;
    location / {
        proxy_pass http://iot_servers;
    }
}
```

## 下一步

- 📖 阅读 [STRUCTURE.md](./STRUCTURE.md) 了解架构
- 🔧 配置协议定义（参考设计文档 §6）
- 🧪 编写集成测试
- 📊 配置监控告警

---

**最后更新：** 2026-12-18
