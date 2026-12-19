# Web 配置页面接口文档

**版本：** v1.0  
**更新：** 2026-12-19  
**后端服务：** iot-server  
**前端项目：** 独立的 Web 配置管理系统

---

## 1. 概述

Web 配置页面用于管理物联网协议配置，包括：
- 协议的增删改查
- 可视化的协议字段编辑（树形结构）
- 配置校验与调试（解码/编码测试）
- 协议启用/禁用

**数据流：**
```
Web 前端 ──HTTP──> iot-server 调试接口（校验、解码、编码、获取 Schema）
         ──直接──> MySQL iot_protocol 表（增删改查）
```

前端**直接读写 MySQL**，不经过 iot-server（减少中间层，简化架构）。  
iot-server 只提供**调试接口**（校验定义、测试解析、获取 Schema），这些接口无副作用、不访问数据库。

---

## 2. 数据库表结构

### iot_protocol

前端直接操作此表。建表 SQL 见 `apps/iot-server/migrations/001_create_iot_protocol.sql`。

```sql
CREATE TABLE iot_protocol (
  id           BIGINT PRIMARY KEY AUTO_INCREMENT,
  code         VARCHAR(64)  NOT NULL UNIQUE COMMENT '协议唯一编码，如 dahua_fire_v104',
  name         VARCHAR(128) NOT NULL COMMENT '协议名称',
  transport    VARCHAR(16)  NOT NULL COMMENT '传输类型: tcp | mqtt',
  enabled      TINYINT(1)   NOT NULL DEFAULT 1 COMMENT '是否启用',
  definition   JSON         NOT NULL COMMENT '协议定义（见下文）',
  created_at   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_enabled (enabled),
  INDEX idx_transport (transport)
);
```

**字段说明：**
- `code`：协议编码，全局唯一，出现在 Kafka topic、Redis key、API 路径中。建议命名规则：`厂商_产品_版本`，如 `dahua_fire_v104`、`jt808_v2019`。只允许小写字母、数字、下划线。
- `name`：给人看的名称，可以是中文。
- `transport`：`tcp` 或 `mqtt`，决定 `definition.transport` 的类型。
- `enabled`：0 禁用，1 启用。iot-server 启动时只加载 `enabled=1` 的协议。
- `definition`：协议定义 JSON，见第 3 节。

---

## 3. 协议定义 JSON 格式（definition 字段）

完整的 JSON Schema 通过 `GET /api/v1/schema` 获取（见第 5.4 节）。  
以下是简化说明和示例。

### 3.1 顶层结构

```jsonc
{
  "transport": { ... },          // 传输层配置（TCP 端口、MQTT 主题等）
  "checksum":  { ... },          // 可选：校验和
  "frame":     [ ...字段 ],      // 一帧的字段树（解码用）
  "identity": {                  // 从解码结果中提取身份字段
    "device_id": "src_addr",     // 设备 ID 的字段路径
    "seq":       "seq"           // 流水号的字段路径
  },
  "kafka_topic": "iot.up.xxx",   // 可选，默认为 iot.up.{code}
  "replies":   { ... },          // 回复模板（确认帧、下行指令）
  "rules":     [ ... ]           // 应答规则（什么帧自动确认、什么帧交给下游）
}
```

### 3.2 transport（传输层配置）

#### TCP 协议

```jsonc
{
  "type": "tcp",
  "port": 9001,                  // 监听端口
  "framing": {                   // 分帧配置
    "mode": "start_length",      // start_length | delimited | fixed
    "start": "4040",             // 起始符（hex）
    "end":   "2323",             // 结束符（hex，可选，用于校验）
    "length_field": {            // 长度字段位置
      "offset": 24,              // 相对帧起始的偏移
      "size": 2,                 // 字段宽度（字节）
      "endian": "little"         // big | little
    },
    "length_adjust": 30,         // 帧总长 = 长度值 + 此调整值
    "max_frame_len": 1024
  },
  "idle_timeout_secs": 300       // 无数据时断开连接（秒）
}
```

**framing.mode 选项：**
- `start_length`：起始符 + 长度字段 + 结束符校验（大华、GB26875）
- `delimited`：起止符分隔，支持转义（JT808）
- `fixed`：固定长度帧

#### MQTT 协议

```jsonc
{
  "type": "mqtt",
  "subscribe": "fire/+/up",              // 订阅主题（实际会加 $share 前缀）
  "device_id_from": {                    // 设备 ID 来源
    "topic_level": 1                     // 从主题第几级提取，或
    // "field": "sn"                     // 从解码后的字段提取
  },
  "payload": "binary",                   // binary：用 frame 解码；json：原样放进 data
  "downlink_topic": "fire/{device_id}/down",  // 下行主题模板
  "qos": 1
}
```

### 3.3 checksum（校验和，可选）

```jsonc
{
  "algo": "sum8",             // sum8 | xor8 | crc16_modbus | crc16_ccitt | crc32
  "from": 2,                  // 起始位置（相对帧起始）
  "to_end": -3,               // 结束位置（负数表示相对帧末尾）
  "at_end": -3,               // 校验值位置（负数表示相对帧末尾）
  "endian": "little"          // 多字节校验值（CRC16/32）需要指定大小端
}
```

### 3.4 frame（字段树）

字段是数组，每个元素是一个字段定义对象。按顺序解析。

**基础类型示例：**

```jsonc
[
  {"type": "skip", "len": 2},                                    // 跳过 2 字节（不输出）
  {"name": "seq", "type": "u16", "endian": "little"},            // 小端 u16
  {"name": "device_id", "type": "ascii", "len": 12, "trim": true}, // ASCII 字符串，去尾部空格和 \0
  {"name": "temp", "type": "u16", "endian": "big", "scale": 0.1, "unit": "°C"}, // 温度，乘 0.1
  {"name": "status", "type": "u8", "enum": {"0": "offline", "1": "online"}},     // 枚举
  {"name": "time", "type": "datetime", "layout": ["ss","mi","hh","dd","MM","yy"]}, // 6 字节时间
  {"name": "imei", "type": "bcd", "len": 8}                      // BCD 码
]
```

**组合类型：struct（结构体）**

```jsonc
{
  "name": "header",
  "type": "struct",
  "len": 25,                   // 可选：限定长度（固定值或引用）
  "fields": [
    {"name": "version", "type": "u8"},
    {"name": "flags", "type": "u8"}
  ]
}
```

**组合类型：repeat（重复）**

```jsonc
{
  "name": "items",
  "type": "repeat",
  "count": {"ref": "item_count"},  // 引用前面字段的值，或固定数字，或 {"until_end": true}
  "item": {
    "type": "struct",
    "fields": [
      {"name": "id", "type": "u16", "endian": "big"},
      {"name": "value", "type": "u8"}
    ]
  }
}
```

**组合类型：switch（按值分支）**

```jsonc
{
  "name": "payload",
  "type": "switch",
  "on": {"ref": "cmd"},           // 根据 cmd 字段的值选分支
  "cases": {
    "1": {"type": "struct", "fields": [{"name": "a", "type": "u8"}]},
    "2": {"type": "struct", "fields": [{"name": "b", "type": "u16", "endian": "big"}]}
  },
  "default": {"type": "raw"}      // 未匹配时的默认（可选）
}
```

**组合类型：tlv（嵌套 TLV）**

```jsonc
{
  "name": "data",
  "type": "tlv",
  "tag": {"size": 2, "endian": "little"},
  "len": {"size": 2, "endian": "little"},
  "count": {"ref": "tlv_count"},   // 可选：TLV 个数，不指定则解析到作用域结束
  "tags": {
    "1": {
      "name": "event",
      "kind": "container",          // container：L 表示子 TLV 个数
      "tags": { ... }               // 嵌套的 tag 定义
    },
    "17": {
      "name": "smoke_density",
      "kind": "leaf",               // leaf：L 表示字节数
      "value": {"type": "u16", "endian": "little", "scale": 0.01}
    }
  },
  "unknown": "raw"                  // 未知 tag 的处理：raw（输出 hex）
}
```

**字段通用参数：**
- `name`：字段名（输出 JSON 的键），省略则不输出（如 skip）
- `type`：字段类型
- `len`：长度，可以是数字或 `{"ref": "字段名"}`
- `endian`：大小端（多字节整数必须）
- `scale` / `offset`：数值缩放与偏移
- `enum`：值到文本的映射
- `unit`：单位（仅作为元数据，调试时显示）

### 3.5 identity（身份字段）

指定从解码结果中提取 `device_id` 和 `seq` 的字段路径。

```jsonc
{
  "device_id": "header.src_addr",  // 路径：header.src_addr
  "seq": "seq"                     // 顶层字段：seq
}
```

### 3.6 replies（回复模板）

定义如何编码下行帧（确认、指令等）。

```jsonc
{
  "ack": {                           // 模板名称（自定义）
    "frame_ref": "frame",            // 使用与解码相同的字段树
    "values": {                      // 每个字段的值
      "seq": "$req.seq",             // 从触发帧取
      "cmd": 3,                      // 常量
      "time": "$now",                // 当前时间
      "src_addr": "$req.dst_addr",   // 地址对调
      "dst_addr": "$req.src_addr",
      "app_len": "$auto.len(app)",   // 自动计算长度
      "app": null                    // 空结构
    }
  }
}
```

**值来源：**
- 常量：`3`、`"AABBCC"`（bytes 用 hex）
- `$req.<路径>`：触发帧的字段（自动确认或下游回执时按 seq 查找）
- `$conn.<路径>`：该连接最近一帧的解码结果
- `$body.<路径>`：下游 HTTP 请求的参数
- `$now`：当前时间
- `$auto.len(<字段>)`：某字段编码后的长度
- `$auto.seq`：本连接的下行流水号

### 3.7 rules（应答规则）

决定收到某种帧后如何处理。按顺序匹配第一条命中的规则。

```jsonc
[
  {
    "when": {"cmd": [2], "type_flag": [135]},  // 条件：cmd=2 且 type_flag=135
    "ack": "auto",                              // 自动确认
    "reply": "ack"                              // 使用 replies.ack 模板
  },
  {
    "when": {"cmd": [4]},
    "ack": "downstream",                        // 不自动确认，等下游回执
    "reply": "ack"
  },
  {
    "when": {"cmd": [3, 5, 6]},                 // 确认帧、应答帧
    "ack": "none"                               // 不回复
  }
]
```

**ack 选项：**
- `auto`：自动回复（用 `reply` 指定的模板）
- `downstream`：等下游通过 HTTP 回复
- `none`：不回复

---

## 4. 前端页面建议结构

### 4.1 协议列表页
- 表格：code、name、transport、enabled、updated_at
- 操作：新建、编辑、启用/禁用、删除、克隆
- 过滤：按 transport、enabled 过滤

### 4.2 协议编辑页

**基本信息：**
- code（创建时填写，之后不可改）
- name
- transport（tcp / mqtt）
- enabled

**配置编辑（分标签页）：**
1. **传输配置**
   - TCP：端口、分帧模式、起止符、长度字段
   - MQTT：订阅主题、payload 类型、下行主题
2. **字段定义**
   - 树形编辑器：每个字段可展开编辑
   - 支持拖拽排序、添加 / 删除 / 复制字段
   - 字段类型选择器（下拉）
   - 对于 struct / repeat / switch / tlv，递归显示子字段
3. **校验和配置**（可选）
4. **身份字段映射**
5. **回复模板**
6. **应答规则**

**辅助功能：**
- **校验**：调用 `POST /api/v1/debug/validate`，显示错误列表（带字段路径）
- **解码测试**：输入 hex，调用 `POST /api/v1/debug/decode`，显示解码结果 + 字段明细（高亮每个字段对应的字节）
- **编码测试**：选择模板，输入参数，调用 `POST /api/v1/debug/encode`，显示生成的 hex
- **导入 / 导出**：JSON 格式

### 4.3 实时监控页（可选）
- 在线设备列表（查 Redis `iot:conn:*`）
- 最近消息（消费 Kafka `iot.up.*`）
- 错误日志（消费 Kafka `iot.error`）

---

## 5. iot-server 调试接口（供前端调用）

所有接口无需认证（内网使用），或通过 `Authorization: Bearer <api_token>` 认证。

### 5.1 校验协议定义

**POST /api/v1/debug/validate**

请求：
```json
{
  "definition": { ... }   // 完整的协议定义 JSON
}
```

响应（成功）：
```json
{
  "valid": true
}
```

响应（失败）：
```json
{
  "valid": false,
  "errors": [
    {"path": "frame[2].endian", "message": "multi-byte integer requires endian"},
    {"path": "frame[5].on", "message": "ref field 'cmd' not found in scope"}
  ]
}
```

**用途：** 保存前校验，前端显示错误（标红对应字段）。

---

### 5.2 解码测试

**POST /api/v1/debug/decode**

请求（方式一：内联定义）：
```json
{
  "definition": { ... },
  "hex": "4040000100..."
}
```

请求（方式二：引用已保存的协议）：
```json
{
  "protocol": "dahua_fire_v104",
  "hex": "4040000100..."
}
```

响应（成功）：
```json
{
  "success": true,
  "data": {                        // 解码结果
    "seq": 1,
    "device_id": "000123456789",
    "cmd": 2,
    "app": { ... }
  },
  "fields": [                      // 字段明细（逐字段）
    {"path": "seq", "offset": 2, "len": 2, "raw_hex": "0100", "value": 1},
    {"path": "device_id", "offset": 4, "len": 12, "raw_hex": "303030313233...", "value": "000123456789"},
    ...
  ],
  "warnings": [                    // 警告
    "app.objects[0].data.tlv: unknown container tag 0x0099, rest as raw"
  ]
}
```

响应（失败）：
```json
{
  "success": false,
  "error": "framing failed: frame too short",
  "offset": 24                     // 出错位置
}
```

**用途：**
- 前端输入 hex，显示解码结果（JSON 树）
- 显示字段明细表，点击某行高亮对应的字节
- 显示 warnings

---

### 5.3 编码测试

**POST /api/v1/debug/encode**

请求（内联定义）：
```json
{
  "definition": { ... },
  "reply": "ack",                  // replies 中的模板名
  "req_hex": "4040...",            // 可选：触发帧（供 $req.* 使用）
  "body": {"seq": 1234, ...}       // 可选：参数（供 $body.* 使用）
}
```

请求（引用协议）：
```json
{
  "protocol": "dahua_fire_v104",
  "reply": "ack",
  "req_hex": "4040...",
  "body": {"seq": 1234}
}
```

响应（成功）：
```json
{
  "success": true,
  "hex": "404003d2...",
  "fields": [                      // 字段明细（逐字段）
    {"path": "seq", "offset": 2, "len": 2, "raw_hex": "d203", "value": 1234},
    ...
  ]
}
```

响应（失败）：
```json
{
  "success": false,
  "error": "field 'app_len': value not provided and cannot auto-calculate"
}
```

**用途：** 测试回复模板能否正确组包。

---

### 5.4 获取 JSON Schema

**GET /api/v1/schema**

响应：
```json
{
  "schema_version": "1.0",
  "definition_schema": { ... }     // 完整的 ProtocolDefinition JSON Schema
}
```

**用途：** 前端根据 Schema 生成表单（如使用 `react-jsonschema-form`），或做客户端校验。

---

## 6. 开发流程建议

### 阶段一：协议 CRUD（1-2 天）
1. 前端实现协议列表页（增删改查，直连 MySQL）
2. 实现协议编辑页的基本信息部分
3. 对接 `POST /api/v1/debug/validate` 接口，保存前校验

### 阶段二：字段编辑器（3-5 天）
1. 实现树形字段编辑器（基础类型）
2. 支持 struct、repeat、switch、tlv（递归）
3. 对接 `POST /api/v1/debug/decode`，显示解码结果

### 阶段三：完整流程（2-3 天）
1. 实现传输配置、校验和、身份字段、回复模板、应答规则的编辑
2. 对接 `POST /api/v1/debug/encode`
3. 完善交互（拖拽排序、克隆、导入导出）

### 阶段四：监控页（可选）
1. 实时设备列表（查 Redis）
2. 消息流监控（消费 Kafka）

---

## 7. 技术选型建议

### 前端框架
- **React + TypeScript**（推荐）
- **Vue 3 + TypeScript**

### UI 组件库
- **Ant Design**（推荐，树形组件、表单组件丰富）
- **Element Plus**（Vue）
- **Material-UI**

### 树形编辑器
- **react-arborist**：高性能树形组件，支持拖拽
- **antd Tree + Form**：自己实现递归渲染

### JSON Schema 表单
- **react-jsonschema-form**：根据 Schema 自动生成表单
- **formily**（阿里开源）：复杂表单解决方案

### Hex 显示
- 自己实现：每 2 个字符一组，点击高亮对应字段
- **hex-viewer** 组件

---

## 8. 示例：完整的简单协议配置

```json
{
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
    {"name": "temp", "type": "u16", "endian": "big", "scale": 0.1},
    {"name": "humidity", "type": "u8"},
    {"type": "skip", "len": 14}
  ],
  "identity": {
    "device_id": "device_id",
    "seq": "seq"
  },
  "kafka_topic": "iot.up.simple",
  "replies": {
    "ack": {
      "frame_ref": "frame",
      "values": {
        "device_id": "$req.device_id",
        "seq": "$req.seq",
        "cmd": 128,
        "temp": 0,
        "humidity": 0
      }
    }
  },
  "rules": [
    {"when": {"cmd": [1, 2]}, "ack": "auto", "reply": "ack"},
    {"when": {"cmd": [128]}, "ack": "none"}
  ]
}
```

---

## 9. 常见问题

**Q1: 前端直接操作 MySQL，安全吗？**  
A: 前端应部署在内网，或通过 VPN 访问。生产环境可加一层 iot-server 的配置管理接口（增删改查），加权限控制。一期为了简化，直接操作 MySQL。

**Q2: 修改协议后多久生效？**  
A: iot-server 启动时加载，修改后需重启。后续可加热加载：前端调用 `POST /api/v1/reload`，iot-server 重新加载 enabled 协议。

**Q3: 如何测试复杂协议？**  
A: 从 Java 版本或真实设备抓一批报文（hex），存为测试用例，逐个调用 `POST /api/v1/debug/decode` 验证。

**Q4: 字段路径是什么？**  
A: 用点号分隔的字段名，如 `header.version`、`app.objects[0].data.tlv`。用于引用（`ref`）和身份字段映射。

**Q5: 如何支持未知的字段类型？**  
A: 定义中标记为 `{"type": "raw", "len": ...}`，解码为 hex 字符串，交给下游兜底解析。

---

**附：设计文档**  
完整的系统设计见 `apps/docs/文档/2026-12-17-iot-server-design.md`。
