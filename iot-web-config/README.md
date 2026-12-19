# IoT Web Config

IoT 协议配置管理系统前端项目

## 技术栈

- **框架**: React 18 + TypeScript
- **构建工具**: Vite 6
- **UI 组件**: Ant Design 5
- **状态管理**: Zustand
- **路由**: React Router 6
- **HTTP 客户端**: Axios
- **样式**: Tailwind CSS + PostCSS

## 功能模块

### 1. 协议管理
- 协议列表（查看、筛选、启用/禁用、删除）
- 新建协议
- 编辑协议
  - 基本信息
  - 传输配置（TCP / MQTT）
  - 字段定义（树形编辑器）
  - 校验和配置
  - 身份字段映射
  - 回复模板
  - 应答规则

### 2. 调试工具
- 解码测试：输入 hex，显示解码结果 + 字段明细
- 编码测试：输入模板参数，显示生成的 hex

### 3. 监控（可选）
- 在线设备列表
- 实时消息流

## 快速开始

### 安装依赖

```bash
pnpm install
```

### 启动开发服务器

```bash
pnpm dev
```

默认访问 http://localhost:5173

### 构建生产版本

```bash
pnpm build
```

### 预览生产构建

```bash
pnpm preview
```

## 环境变量

创建 `.env.local` 文件：

```bash
# API 地址（iot-server 地址）
VITE_BASE_URL=http://localhost:8080

# API 路径前缀
VITE_API_URL=/api/v1

# 默认首页
VITE_APP_HOMEPAGE=/protocols
```

## 目录结构

```
iot-web-config/
├── src/
│   ├── api/              # API 接口定义
│   ├── components/       # 通用组件
│   │   ├── auth/         # 认证组件
│   │   ├── layout/       # 布局组件
│   │   ├── loading/      # 加载组件
│   │   └── ui/           # UI 组件
│   ├── config/           # 配置文件
│   │   ├── routes.ts     # 路由常量
│   │   └── mockRoutes.ts # Mock 路由数据
│   ├── hooks/            # 自定义 Hooks
│   ├── lib/              # 工具函数
│   │   └── request.ts    # Axios 封装
│   ├── pages/            # 页面组件
│   │   ├── protocols/    # 协议管理页面
│   │   ├── debug/        # 调试工具页面
│   │   ├── Login.tsx     # 登录页
│   │   └── ErrorPage.tsx # 错误页
│   ├── providers/        # Context Providers
│   ├── router/           # 路由配置
│   ├── stores/           # Zustand 状态管理
│   ├── types/            # TypeScript 类型定义
│   ├── App.tsx           # 应用入口
│   └── main.tsx          # 渲染入口
├── public/               # 静态资源
├── .env.development      # 开发环境变量
├── .env.production       # 生产环境变量
├── package.json
├── tsconfig.json
└── vite.config.ts
```

## 开发进度

- [x] 项目初始化与基础架构
- [x] 协议列表页（Mock 数据）
- [x] 协议编辑页（基本功能）
  - [x] 基本信息编辑
  - [x] 传输配置（TCP/MQTT）
  - [x] 协议定义 JSON 编辑
  - [ ] 可视化字段树编辑器（待实现）
- [x] 调试工具页
  - [x] 解码测试（UI 完成，待对接 API）
  - [x] 编码测试（UI 完成，待对接 API）
- [ ] 协议 API 对接（真实 MySQL CRUD）
- [ ] 完整的协议编辑流程

## 后端接口依赖

本项目依赖 `iot-server` 提供的以下接口：

- `POST /api/v1/debug/validate` - 校验协议定义
- `POST /api/v1/debug/decode` - 解码测试
- `POST /api/v1/debug/encode` - 编码测试
- `GET /api/v1/schema` - 获取协议定义 JSON Schema

数据库操作（协议 CRUD）当前通过前端直连 MySQL，生产环境建议通过 iot-server 提供管理接口。

## 相关文档

- [Web 配置页面接口文档](../apps/docs/文档/Web配置页面接口文档.md)
- [iot-server 设计文档](../apps/docs/文档/2026-12-17-iot-server-design.md)
- [iot-server 项目文档](../apps/iot-server/STRUCTURE.md)

## License

MIT
