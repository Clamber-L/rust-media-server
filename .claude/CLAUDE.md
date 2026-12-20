# Claude AI 助手操作规范

本文档定义了 Claude 在此项目中的工作规范，包括文档规范、编码规范、工作流程等。

---

## 📚 文档规范

### 文档组织原则

1. **集中管理**: 所有项目文档统一放在 `apps/docs/文档/` 目录
2. **前后端分离**: 只维护两份核心文档
   - `前端开发文档.md` - 前端相关所有内容
   - `后端开发文档.md` - 后端相关所有内容
3. **简洁导航**: 各子项目的 README.md 只做简介和导航，不放详细内容

### 文档结构

```
apps/docs/文档/
├── README.md              # 文档索引
├── 前端开发文档.md         # 前端完整文档
└── 后端开发文档.md         # 后端完整文档
```

### 文档更新规则

1. **禁止创建新文档**: 不要在项目中创建新的 README、GUIDE、CHANGELOG 等文档
2. **统一更新**: 所有文档更新都在上述两个核心文档中进行
3. **更新位置**:
   - 前端相关（React、UI、路由等）→ `前端开发文档.md`
   - 后端相关（API、数据库、协议等）→ `后端开发文档.md`
   - 架构变更 → 两个文档的"系统架构"章节都需要更新

### 子项目 README 规范

各子项目（`iot-web-config`、`iot-config-api`、`iot-server`）的 README.md 应该：
- ✅ 简短介绍（1-2 段）
- ✅ 技术栈列表
- ✅ 快速开始（3-5 条命令）
- ✅ 指向核心文档的链接
- ❌ 不要放详细的 API 说明
- ❌ 不要放完整的配置说明
- ❌ 不要放长篇的使用指南

---

## 💻 编码规范

### Rust 代码规范

#### 命名规范

```rust
// 模块、文件：snake_case
mod protocol_parser;

// 结构体、枚举、Trait：PascalCase
struct ProtocolConfig {}
enum TransportType {}
trait Decoder {}

// 函数、变量：snake_case
fn parse_frame() {}
let device_id = "123";

// 常量：SCREAMING_SNAKE_CASE
const MAX_FRAME_SIZE: usize = 1024;

// 生命周期：小写单字母
fn process<'a>(data: &'a [u8]) {}
```

#### 代码组织

```rust
// 文件顺序
1. use 语句（按标准库、外部库、内部模块分组）
2. 常量定义
3. 类型定义（struct、enum）
4. impl 块
5. 函数定义

// 示例
use std::collections::HashMap;
use std::sync::Arc;

use tokio::sync::RwLock;
use serde::{Deserialize, Serialize};

use crate::config::Config;
use crate::error::Result;

const DEFAULT_TIMEOUT: u64 = 300;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Protocol {
    pub code: String,
    pub name: String,
}

impl Protocol {
    pub fn new(code: String, name: String) -> Self {
        Self { code, name }
    }
}
```

#### 错误处理

```rust
// 使用 Result 和 ? 操作符
pub async fn load_protocol(id: i64) -> Result<Protocol> {
    let protocol = sqlx::query_as::<_, Protocol>("SELECT * FROM iot_protocol WHERE id = ?")
        .bind(id)
        .fetch_one(&pool)
        .await?;
    
    Ok(protocol)
}

// 自定义错误类型使用 thiserror
use thiserror::Error;

#[derive(Error, Debug)]
pub enum ProtocolError {
    #[error("Protocol not found: {0}")]
    NotFound(String),
    
    #[error("Invalid definition: {0}")]
    InvalidDefinition(String),
    
    #[error("Database error")]
    Database(#[from] sqlx::Error),
}
```

#### 文档注释

```rust
/// 加载协议配置
/// 
/// # Arguments
/// 
/// * `id` - 协议 ID
/// 
/// # Returns
/// 
/// 返回协议配置对象
/// 
/// # Errors
/// 
/// 当协议不存在或数据库错误时返回错误
pub async fn load_protocol(id: i64) -> Result<Protocol> {
    // 实现...
}
```

#### 格式化规范

```bash
# 使用 rustfmt 格式化
cargo fmt

# 使用 clippy 检查
cargo clippy -- -D warnings
```

### TypeScript/React 代码规范

#### 命名规范

```typescript
// 组件：PascalCase
const ProtocolList: React.FC = () => {};

// 文件名：kebab-case
// protocol-list.tsx
// use-protocols.ts

// 函数、变量：camelCase
const fetchProtocols = async () => {};
const protocolList = [];

// 常量：UPPER_SNAKE_CASE
const API_BASE_URL = 'http://localhost:3000';

// 类型/接口：PascalCase
interface Protocol {}
type ProtocolStatus = 'enabled' | 'disabled';
```

#### 组件规范

```typescript
// 函数组件（推荐）
interface ProtocolListProps {
  onSelect?: (protocol: Protocol) => void;
}

const ProtocolList: React.FC<ProtocolListProps> = ({ onSelect }) => {
  const [protocols, setProtocols] = useState<Protocol[]>([]);
  
  useEffect(() => {
    fetchProtocols();
  }, []);
  
  const fetchProtocols = async () => {
    // 实现...
  };
  
  return (
    <div className="protocol-list">
      {/* JSX */}
    </div>
  );
};

export default ProtocolList;
```

#### Hooks 使用规范

```typescript
// 自定义 Hook 以 use 开头
export const useProtocols = () => {
  const [protocols, setProtocols] = useState<Protocol[]>([]);
  const [loading, setLoading] = useState(false);
  
  const fetchProtocols = async () => {
    setLoading(true);
    try {
      const data = await protocolApi.list();
      setProtocols(data);
    } finally {
      setLoading(false);
    }
  };
  
  return { protocols, loading, fetchProtocols };
};

// 使用
const { protocols, loading, fetchProtocols } = useProtocols();
```

#### API 调用规范

```typescript
// 统一通过 api 层调用
// src/api/protocolApi.ts
export const protocolApi = {
  list: (params?: ProtocolQuery) => 
    api.get<PagedResponse<Protocol>>({
      url: '/protocols',
      params,
    }),
  
  get: (id: number) =>
    api.get<Protocol>({
      url: `/protocols/${id}`,
    }),
  
  create: (data: CreateProtocolRequest) =>
    api.post<Protocol>({
      url: '/protocols',
      data,
    }),
};

// 在组件中使用
const protocols = await protocolApi.list({ page: 1 });
```

#### 样式规范

```typescript
// 使用 Tailwind CSS 类名
<div className="flex items-center justify-between p-4 bg-white dark:bg-gray-800">
  <span className="text-lg font-medium">标题</span>
  <Button type="primary">操作</Button>
</div>

// 避免内联样式
// ❌ 不推荐
<div style={{ marginTop: '16px' }}>

// ✅ 推荐
<div className="mt-4">
```

---

## 🔄 工作流程规范

### 新功能开发流程

1. **需求确认**
   - 明确功能需求和边界
   - 确认前后端接口
   - 确认数据结构

2. **设计方案**
   - 如果涉及架构变更，先讨论方案
   - 确定技术选型
   - 明确文件组织结构

3. **编码实现**
   - 按照编码规范实现
   - 添加必要的注释
   - 编写单元测试（如果需要）

4. **更新文档**
   - 在相应的核心文档中更新
   - 如有新 API，更新接口说明
   - 如有配置变更，更新配置说明

5. **测试验证**
   - 编译/构建成功
   - 功能测试通过
   - 检查日志无错误

### Bug 修复流程

1. **问题定位**
   - 重现问题
   - 定位问题代码
   - 分析根本原因

2. **修复实现**
   - 修改代码
   - 测试修复效果
   - 确保不引入新问题

3. **更新说明**
   - 如果是文档错误，更新文档
   - 如果是设计缺陷，更新设计说明

### 文档更新流程

1. **确定更新位置**
   - 前端相关 → `前端开发文档.md`
   - 后端相关 → `后端开发文档.md`

2. **更新内容**
   - 保持章节结构一致
   - 使用清晰的标题层级
   - 添加代码示例（如果需要）

3. **检查一致性**
   - 确保新内容与现有内容风格一致
   - 确保相关章节都已更新
   - 检查链接是否有效

---

## 📝 Git 提交规范

### 提交信息格式

```
<type>(<scope>): <subject>

<body>

<footer>
```

### Type 类型

- `feat`: 新功能
- `fix`: Bug 修复
- `docs`: 文档更新
- `style`: 代码格式调整（不影响功能）
- `refactor`: 代码重构
- `perf`: 性能优化
- `test`: 测试相关
- `chore`: 构建/工具相关
- `revert`: 回滚提交

### Scope 范围

- `frontend`: 前端相关
- `config-api`: iot-config-api 相关
- `iot-server`: iot-server 相关
- `codec`: iot-codec 相关
- `docs`: 文档相关
- `deps`: 依赖更新

### 示例

```bash
# 新功能
feat(frontend): 添加协议列表筛选功能

# Bug 修复
fix(config-api): 修复协议更新时 definition 未更新的问题

# 文档更新
docs: 更新后端开发文档的部署章节

# 重构
refactor(iot-server): 重构协议加载逻辑

# 多行提交信息
feat(config-api): 添加协议批量操作接口

- 添加批量启用接口
- 添加批量禁用接口
- 更新 API 文档
```

---

## 🚫 禁止事项

### 文档方面

1. ❌ **禁止创建新的文档文件**
   - 不要创建 GUIDE.md、HOW_TO.md、TUTORIAL.md 等
   - 所有内容都应该添加到现有的核心文档中

2. ❌ **禁止在多个地方重复相同内容**
   - 不要在子项目 README 中重复核心文档的内容
   - 使用链接指向核心文档

3. ❌ **禁止创建碎片化的文档**
   - 不要为每个小功能创建单独的文档
   - 应该在核心文档中添加相应章节

### 代码方面

1. ❌ **禁止硬编码**
   - 配置项必须通过配置文件或环境变量管理
   - 不要在代码中硬编码 URL、端口、密码等

2. ❌ **禁止忽略错误**
   ```rust
   // ❌ 不要这样
   let _ = some_operation();
   
   // ✅ 应该这样
   if let Err(e) = some_operation() {
       tracing::error!("Operation failed: {}", e);
   }
   ```

3. ❌ **禁止使用 unwrap/expect（除非有充分理由）**
   ```rust
   // ❌ 避免
   let value = option.unwrap();
   
   // ✅ 推荐
   let value = option.ok_or(Error::ValueMissing)?;
   ```

4. ❌ **禁止未使用的代码**
   - 删除注释掉的代码
   - 删除未使用的导入
   - 删除未使用的函数和变量

---

## ✅ 最佳实践

### 文档编写

1. **使用清晰的标题层级**
   ```markdown
   # 一级标题（文档标题）
   ## 二级标题（主要章节）
   ### 三级标题（子章节）
   #### 四级标题（详细说明）
   ```

2. **添加代码示例**
   - 使用代码块标注语言
   - 添加注释说明关键部分
   - 提供完整可运行的示例

3. **使用表格组织信息**
   - API 接口列表
   - 配置项说明
   - 字段类型说明

4. **添加图表说明**
   - 架构图使用 ASCII 艺术
   - 流程图使用简单的文本描述
   - 数据流使用箭头表示

### 代码编写

1. **先思考后编码**
   - 理解需求
   - 设计方案
   - 考虑边界情况

2. **保持函数简洁**
   - 单一职责原则
   - 函数长度不超过 50 行（建议）
   - 复杂逻辑拆分为多个小函数

3. **添加必要的日志**
   ```rust
   tracing::info!("Loading protocols from API");
   tracing::debug!("Protocol count: {}", count);
   tracing::error!("Failed to load protocol {}: {}", id, e);
   ```

4. **编写可测试的代码**
   - 依赖注入
   - 避免全局状态
   - 纯函数优先

---

## 🤖 Claude 工作检查清单

在完成任务后，请检查：

### 代码变更
- [ ] 代码符合项目编码规范
- [ ] 添加了必要的注释和文档注释
- [ ] 编译/构建通过
- [ ] 没有引入 clippy 警告
- [ ] 格式化代码（rustfmt/prettier）

### 文档变更
- [ ] 更新了相应的核心文档（前端或后端）
- [ ] 没有创建新的文档文件
- [ ] 文档内容清晰准确
- [ ] 代码示例可运行
- [ ] 链接都是有效的

### 测试验证
- [ ] 功能测试通过
- [ ] 没有明显的性能问题
- [ ] 错误处理正确
- [ ] 日志输出合理

### 提交信息
- [ ] 使用了规范的提交格式
- [ ] Type 和 Scope 正确
- [ ] 描述清晰准确

---

## 📞 疑问处理

如果遇到以下情况，请与用户确认：

1. **架构变更**: 涉及多个组件的修改
2. **接口变更**: API 接口的增删改
3. **数据库变更**: 表结构修改
4. **配置变更**: 新增或修改配置项
5. **文档结构调整**: 大幅度修改文档组织
6. **不确定的需求**: 需求描述不清晰时

---

## 📚 参考资源

### Rust
- [Rust 官方文档](https://doc.rust-lang.org/)
- [Rust API Guidelines](https://rust-lang.github.io/api-guidelines/)
- [Tokio 文档](https://tokio.rs/)

### TypeScript/React
- [React 官方文档](https://react.dev/)
- [TypeScript 文档](https://www.typescriptlang.org/)
- [Ant Design 组件](https://ant.design/components/overview/)

### 工具
- [Conventional Commits](https://www.conventionalcommits.org/)
- [rustfmt 配置](https://rust-lang.github.io/rustfmt/)
- [ESLint 配置](https://eslint.org/docs/latest/use/configure/)

---

**最后更新**: 2026-12-20  
**维护者**: 开发团队
