# Claude AI 助手配置

此目录包含 Claude AI 助手在本项目中的操作规范和配置。

## 📄 文件说明

- **CLAUDE.md** - Claude 操作规范（完整版）
  - 文档规范
  - 编码规范（Rust + TypeScript）
  - 工作流程
  - Git 提交规范
  - 最佳实践

## 🎯 快速参考

### 文档规范核心原则

1. ✅ 只维护两份核心文档：`前端开发文档.md` 和 `后端开发文档.md`
2. ❌ 禁止创建新的文档文件
3. ✅ 子项目 README 只做导航，不放详细内容

### 编码规范核心原则

**Rust**:
- 命名：snake_case（函数/变量）、PascalCase（类型）
- 错误处理：使用 Result + ?
- 格式化：cargo fmt + cargo clippy

**TypeScript**:
- 命名：camelCase（函数/变量）、PascalCase（组件/类型）
- 组件：函数组件优先
- 样式：Tailwind CSS 类名

### Git 提交规范

```
<type>(<scope>): <subject>

type: feat|fix|docs|style|refactor|perf|test|chore
scope: frontend|config-api|iot-server|codec|docs
```

## 📖 使用说明

每次开始工作时，Claude 会自动读取 `CLAUDE.md` 中的规范。

如需修改规范，请直接编辑 `CLAUDE.md` 文件。

---

**最后更新**: 2026-12-20
