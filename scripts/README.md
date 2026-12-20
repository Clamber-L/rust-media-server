# 运行脚本说明

本目录包含用于开发和部署的便捷脚本。

## 📂 脚本列表

### 开发脚本（快速启动）

| 脚本 | 说明 | 用途 |
|-----|------|------|
| `dev-iot-api.sh` | 开发模式运行 iot-api | 日常开发、调试 |
| `dev-iot-server.sh` | 开发模式运行 iot-server | 日常开发、调试 |

**特点**:
- ✅ 快速编译（增量编译几秒）
- ✅ 自动设置 debug 日志级别
- ✅ 包含调试信息

### 生产脚本（优化运行）

| 脚本 | 说明 | 用途 |
|-----|------|------|
| `run-iot-api.sh` | Release 模式运行 iot-api | 生产部署、性能测试 |
| `run-iot-server.sh` | Release 模式运行 iot-server | 生产部署、性能测试 |

**特点**:
- ✅ 完全优化的二进制
- ✅ 运行速度快
- ✅ 检查配置文件

### 工具脚本

| 脚本 | 说明 | 用途 |
|-----|------|------|
| `build-all.sh` | 编译所有应用 | CI/CD、批量构建 |

## 🚀 使用示例

### 日常开发

```bash
# 开发 iot-api
./scripts/dev-iot-api.sh

# 开发 iot-server
./scripts/dev-iot-server.sh
```

### 生产运行

```bash
# 运行 iot-api (需要先配置 config.toml)
./scripts/run-iot-api.sh

# 运行 iot-server (需要先配置 config.toml)
./scripts/run-iot-server.sh
```

### 编译所有应用

```bash
# 一次性编译所有应用
./scripts/build-all.sh
```

## 💡 提示

1. **首次运行**: 第一次运行会编译所有依赖，需要几分钟
2. **增量编译**: 之后修改代码，增量编译通常只需要几秒
3. **配置文件**: 生产脚本需要配置文件，开发脚本可以没有
4. **权限**: 如果提示权限错误，运行 `chmod +x scripts/*.sh`

## 📖 更多信息

详细的开发指南请查看：[DEVELOPMENT_GUIDE.md](../DEVELOPMENT_GUIDE.md)
