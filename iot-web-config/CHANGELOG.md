# 改造日志

## 2026-12-19 - 从 react-template 改造为 iot-web-config

### 重命名
- 项目名称：`react-docs-project` → `iot-web-config`
- 版本号：`0.0.0` → `0.1.0`

### 环境变量调整
- API 地址：`http://localhost:8011/admin` → `http://localhost:8080`
- API 路径：`/api` → `/api/v1`
- 默认首页：`/dashboard/dashboard-console` → `/protocols`

### 清理不需要的页面
删除以下示例页面：
- `src/pages/Analysis` - 分析页
- `src/pages/AntdDemo` - Ant Design 示例
- `src/pages/AntdFallback` - Fallback 示例
- `src/pages/ComponentsBasic` - 基础组件示例
- `src/pages/Dashboard` - 仪表板
- `src/pages/SimpleAntdDemo` - 简单示例
- `src/pages/Menu` - 菜单管理
- `src/pages/Role` - 角色管理
- `src/pages/User` - 用户管理
- `src/pages/dragVerify` - 拖拽验证
- `src/pages/icon` - 图标示例

### 新增页面
- `src/pages/protocols/ProtocolList.tsx` - 协议列表页（占位）
- `src/pages/protocols/ProtocolEdit.tsx` - 协议编辑页（占位）
- `src/pages/debug/DebugDecode.tsx` - 解码测试页（占位）
- `src/pages/debug/DebugEncode.tsx` - 编码测试页（占位）
- `src/pages/index.ts` - 页面统一导出

### 路由配置调整
- `src/config/routes.ts` - 更新为 IoT 协议管理系统路由
- `src/config/mockRoutes.ts` - 更新为新的路由结构
- `src/mock/routeData.ts` - 更新为新的 Mock 数据

### Hooks 修复
- `src/hooks/use-permission-routes.tsx` - 修复组件路径映射逻辑，使用 `componentMap` 明确映射组件路径

### 文档
- 新增 `README.md` - 项目说明文档
- 新增 `CHANGELOG.md` - 本文件

## 下一步计划
1. ~~实现协议 CRUD（连接 MySQL）~~
2. ~~实现树形字段编辑器~~（待完善，当前为 JSON 文本编辑）
3. ~~对接 iot-server 调试接口（校验、解码、编码）~~（待后端接口）
4. 完善协议编辑流程

## 2026-12-19 晚 - 实现核心页面功能

### 新增功能
- ✅ 侧边栏菜单图标支持（ApiOutlined、BugOutlined）
- ✅ 协议添加/编辑页面
  - 基本信息编辑（code、name、transport、enabled）
  - 传输配置（TCP/MQTT 分别配置）
  - 协议定义 JSON 编辑（带格式化和校验）
  - 表单验证完整
- ✅ 解码测试页面
  - 协议选择
  - Hex 输入（带格式验证）
  - 解码结果展示（JSON + 字段明细表格）
  - 警告信息显示
- ✅ 编码测试页面
  - 协议和模板选择
  - 触发帧 Hex 输入（可选）
  - 参数 JSON 编辑
  - 编码结果展示（带空格/无空格两种格式）
  - 一键复制功能
  - 填充示例功能

### 技术细节
- 使用 Ant Design Tabs 组织表单
- JSON 编辑支持格式化和实时校验
- 表格支持响应式滚动
- 所有页面支持移动端适配

## 2026-12-19 晚 - 完善字段编辑器

### 字段编辑器增强
- ✅ 新增字段类型
  - 字符串: utf8/gbk/hex
  - 特殊: fixed（固定值，如启动符/结束符）
- ✅ 新增字段属性
  - **字段标题** - 中文描述
  - **数据应用类型** - 标识字段用途（启动符/结束符/设备ID/流水号/长度/校验和等）
  - **固定值** - 用于启动符/结束符（如 @@ 或 4040）
  - **字符集** - UTF-8/GBK/ASCII
  - **偏移量** - 用于温度等偏移值
  - **枚举映射** - 文本输入（0=离线,1=在线）自动转为 JSON
  - **时间布局** - 文本输入（ss,mi,hh,dd,MM,yy）自动转为数组
  - **参与校验和计算** - 标记是否包含在校验和范围内
  - **参与长度计算** - 标记是否包含在长度计算范围内
- ✅ 树形展示优化
  - 显示字段标题（中文）
  - 显示数据应用类型标签
  - 显示缩放系数和单位
  - 显示校验和/长度标记
  - 大端/小端用中文标签显示
  - 只在组合类型字段上显示 "+" 按钮
- ✅ 表单优化
  - 根据字段类型动态显示参数
  - 枚举和布局支持文本输入（易用）
  - 编辑时自动回显文本格式
  - 完善的 tooltip 说明
  - 友好的提示信息

### 对齐旧系统
参考旧系统数据库表 `protocol_main_content` 的字段：
- `title` → 字段标题
- `data_application_type` → 数据应用类型
- `fixed_value` → 固定值
- `decode_method` → 字节序（高位在前/低位在前）
- `is_check_sum` → 参与校验和计算
- `is_length_sum` → 参与长度计算
- `character` → 字符集
