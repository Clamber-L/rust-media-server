# Rust Media Server

一个基于 Rust 的多媒体和物联网服务集合。

## 项目组成

### 物联网相关

- **iot-web-config** - Web 前端管理界面
- **iot-config-api** - 协议配置管理 API 服务
- **iot-server** - 设备接入服务
- **iot-codec** - 协议编解码库

### 多媒体相关

- **media-server** - 媒体服务器
- **sip-server** - SIP 服务器
- 其他媒体相关模块...

## 文档

### IoT 物联网系统文档

集中在 `apps/docs/文档/` 目录：

- **[前端开发文档](apps/docs/文档/前端开发文档.md)** - Web 前端完整开发文档
- **[后端开发文档](apps/docs/文档/后端开发文档.md)** - 后端服务完整开发文档

### 快速开始

#### 1. 启动基础服务

```bash
# 使用 Docker Compose 启动 MySQL、Redis、Kafka
docker-compose up -d
```

#### 2. 启动后端服务

```bash
# iot-config-api (协议配置管理)
cd apps/iot-config-api
cp config.example.toml config.toml
cargo run --release

# iot-server (设备接入)
cd apps/iot-server
cp config.example.toml config.toml
cargo run --release
```

#### 3. 启动前端

```bash
cd iot-web-config
pnpm install
pnpm dev
```

访问 http://localhost:5173

默认账号: `admin` / `123456`

---

## 🤖 AI 助手规范

本项目使用 Claude AI 辅助开发。所有开发规范、文档规范、编码规范都定义在：

**[.claude/CLAUDE.md](.claude/CLAUDE.md)**

包含：
- 📚 文档规范（如何组织和更新文档）
- 💻 编码规范（Rust + TypeScript）
- 🔄 工作流程规范
- 📝 Git 提交规范
- ✅ 最佳实践

**使用 Claude 开发前请先阅读此规范文档。**

---

## 技术栈

### 后端
- Rust + Tokio (异步运行时)
- Axum (Web 框架)
- SQLx (MySQL)
- rdkafka (Kafka)
- redis-rs (Redis)

### 前端
- React 18 + TypeScript
- Vite 6
- Ant Design 5
- TailwindCSS

## 系统架构

```
Web 前端 ──> iot-config-api ──> MySQL
                 ↓
            iot-server ──> Redis + Kafka
                 ↓
            IoT 设备
```

详细架构说明请参考 [后端开发文档](apps/docs/文档/后端开发文档.md)。

## License

MIT
