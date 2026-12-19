# iot-server 设计文档

- 日期：2026-12-17
- 状态：待评审
- 参考协议：`apps/docs/协议/` 下的 GB/T 26875.3-2011 与《消防终端与平台通讯国标协议 v1.04》（大华，以下简称"大华协议"）

---

## 1. 背景与意图

需要接入多家厂商的物联网设备（当前以消防终端为主），设备通过 **厂商私有 TCP 协议** 或 **MQTT** 上报数据。各厂商报文格式不同，但大部分遵循类似 GB/T 26875.3 的二进制帧结构。

目标是做一个**纯接入层**服务 `iot-server`：

- 把各种二进制报文按**数据库中的协议配置**解析成统一的结构化 JSON，发往 Kafka；
- 负责协议层面的应答（确认帧），以及把下游的业务回执 / 指令按协议组包后下发给设备；
- **不包含任何业务逻辑**，业务判断全部交给下游服务。

之所以用"配置驱动"而不是每个协议写代码：新增一个厂商、或厂商协议升级（大华协议几年内改了 30 多个版本）时，只改配置、不改代码、不发版。

## 2. 目标 / 非目标 / 反目标

### 目标
1. 一个进程监听多个 TCP 端口，每个端口绑定一种私有协议；同时作为 MQTT 客户端订阅外部 EMQX。
2. 协议格式由 MySQL 中的 JSON 配置描述，可表达：分帧（起止符 + 长度字段）、字段顺序、字节数、大小端、整数 / 字符串 / BCD / 时间 / 位域、数值缩放与枚举、按字段值分支（switch）、重复结构（repeat）、嵌套 TLV、校验和。
3. 解析结果以统一信封格式写入 Kafka，每个协议一个 topic。
4. 协议级确认帧由 `iot-server` 按配置模板自动回复；需要下游判断的回执由下游通过 HTTP 调用下发。
5. 支持多实例部署：设备连接所在实例记录在 Redis，下行请求可从任意实例进入并被转发到正确实例。
6. 提供"调试解析 / 配置校验"HTTP 接口，供独立的 Web 配置项目使用。

### 非目标（本期不做）
- Web 配置页面及配置的增删改（由**独立的 Web 项目**负责，直接读写 MySQL）。
- 配置热加载：配置只在启动时加载，改配置后重启生效。
- 内嵌脚本引擎：配置表达不了的部分以原始 hex 透传，由下游兜底解析。
- UDP / CoAP / LwM2M 接入（大华协议有这些形式，本期只做 TCP 与 MQTT，但监听层抽象不应阻碍以后加 UDP）。
- 下行指令的超时重发：由下游负责（`iot-server` 保持无状态）。
- TLS。

### 反目标（即使能跑也算失败）
- `iot-server` 里出现业务判断或业务状态。
- 下游需要理解字节格式才能下发回执（下游只提交结构化 JSON）。
- 一个协议配置写错导致整个服务（所有协议）起不来。
- 设备重传导致下游收到无法识别的重复消息（必须要么去重、要么明确标记）。

## 3. 约束

- 语言 Rust，位于现有 workspace（`rust-media-server`），与 media / sip 部分无耦合。
- 外部依赖：MySQL（协议配置）、Kafka（上行）、Redis（连接路由）、EMQX（MQTT Broker，外置）。均由使用者自行搭建。
- 大华协议特征（必须能表达，见 §6.6 完整示例）：
  - 帧：`@@` + 控制单元 25B + 应用数据单元（≤512B）+ 校验和 1B + `##`，**无转义**，帧长由控制单元中的"应用数据单元长度"决定（总长 = 长度 + 30）。
  - 同一帧内大小端混用：流水号、长度为小端；源 / 目的地址为大端；SN 为 ASCII；IMEI 为 BCD；时间标签为"秒分时日月年"各 1B。
  - 校验和：控制单元 + 应用数据单元的字节累加和，取低 8 位。
  - 应用数据单元：类型标志 1B + 信息对象数目 1B + N 个信息对象，信息对象结构由类型标志决定。
  - 通用数据帧（类型标志 0x87）的信息体中有 2B 的"数据总长度"界定其后的 TLV 区域；TLV 为 Type 2B + Length 2B，可嵌套，**叶子节点 L = 字节数，容器节点 L = 子 TLV 个数**。
  - 确认帧：命令字 0x03，应用数据单元长度 0，回带原业务流水号。
  - 设备未收到确认会以**相同流水号**重发（≤30s 超时，约 3 次）。

## 4. 方案选择（Approaches）

### 4.1 解析引擎

| 方案 | 说明 | 取舍 |
|---|---|---|
| **A. 声明式字段树 + 运行时解释器（选定）** | MySQL 中存 JSON 字段树，启动时编译为内存结构，通用解释器按树读写字节 | Web 页面可做结构化编辑与校验；同一份定义既解析又组包；性能好。需自研解释器；极端协议表达力有上限 |
| B. 每协议一段脚本（rhai / Lua） | 配置即代码 | 表达力无限，但实施人员无法配置、无法结构化校验，解析与组包要写两遍 |
| C. A + 脚本字段兜底 | A 之外允许某个字段用脚本解析 | **不做**：用户决定配置不了的部分直接以 hex 透传给下游兜底 |

注：`deku` / `binrw` 是编译期 derive，与"配置存在数据库"不匹配，不采用。

### 4.2 私有 TCP 的下行路由（多实例）

| 方案 | 取舍 |
|---|---|
| 所有实例各自消费完整下行 topic，非本机连接则丢弃 | 简单但每条消息被读 N 次 |
| 下行 topic + Redis Pub/Sub 实例间转发 | 不持久，链路较长 |
| 每实例一个 Kafka topic | 精确但要管理 topic 生命周期 |
| 下游查 Redis 直接 HTTP 调目标实例 | 精确、同步，但下游要了解 iot 内部路由 |
| **HTTP 统一入口 + 实例间转发（选定）** | 下游只调一个负载均衡地址；收到请求的实例查 Redis，不在本机则 HTTP 转发给目标实例。结果同步返回，下游不感知实例与 Redis。代价：偶尔多一跳内网转发 |

### 4.3 MQTT 接入

| 方案 | 取舍 |
|---|---|
| iot-server 自己做 Broker | 工作量大，重复造轮子 |
| **外置 EMQX，iot-server 作为客户端（选定）** | 多实例用共享订阅 `$share/...` 自动分摊上行；下行任何实例都可直接 publish，**MQTT 不需要 Redis 路由** |

## 5. 总体架构

```
                       ┌──────────────────────── iot-server 实例 (N 个) ─────────────────────────┐
 私有TCP设备 ──TCP:9001──▶│ Listener ─▶ Framer ─▶ iot-codec 解码 ─▶ 去重 ─▶ Kafka Producer ──────────┼─▶ Kafka  iot.up.{protocol}
 私有TCP设备 ──TCP:9002──▶│    │                        │                                         │
                        │    │                        └─▶ 自动确认（按模板编码）─▶ 回写连接        │
                        │    └─ ConnRegistry(本地) ⇄ Redis  iot:conn:{protocol}:{device_id}        │
 MQTT设备 ─▶ EMQX ──$share订阅──▶ MqttIngress ─▶ iot-codec 解码 / JSON透传 ─▶ Kafka Producer         │
                        │                                                                        │
 下游服务 ──HTTP(LB)────▶│ Downlink API ─▶ 查 Redis ─┬─ 本机：编码 ─▶ 写 TCP 连接                   │
                        │                          ├─ 他机：HTTP 转发 /internal/v1/send          │
                        │                          └─ MQTT：编码 ─▶ publish 到 EMQX               │
 Web配置项目 ──HTTP─────▶│ Debug API（validate / decode / encode）                                │
                        └────────────────────────────────────────────────────────────────────────┘
 MySQL iot_protocol ◀── 启动时加载（Web 配置项目负责写入）
```

### 5.1 代码组织

- `crates/iot-codec`：**纯库，无 IO**。协议定义的数据结构（serde）、定义校验与编译、分帧器、解码器、编码器、JSON Schema 导出。所有协议正确性测试集中在这里。
- `apps/iot-server`：IO 层。TCP 监听、MQTT 客户端、Kafka、Redis、MySQL 加载、HTTP（下行 / 调试 / 内部转发）、启动与优雅退出。

## 6. 协议配置模型（核心）

### 6.1 MySQL 表

```sql
CREATE TABLE iot_protocol (
  id           BIGINT PRIMARY KEY AUTO_INCREMENT,
  code         VARCHAR(64)  NOT NULL UNIQUE,   -- 协议唯一编码，如 dahua_fire_v104，出现在 topic、Redis key、API 中
  name         VARCHAR(128) NOT NULL,
  transport    VARCHAR(16)  NOT NULL,          -- 'tcp' | 'mqtt'
  enabled      TINYINT(1)   NOT NULL DEFAULT 1,
  definition   JSON         NOT NULL,          -- 协议定义，见下文
  updated_at   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);
```

表结构由 `iot-server` 仓库维护（提供 migration SQL），Web 项目按此读写。

### 6.2 协议定义（definition）顶层结构

```jsonc
{
  "transport": { ... },          // tcp: 端口、分帧；mqtt: 订阅主题、payload 格式
  "checksum":  { ... },          // 可选
  "frame":     [ ...字段 ],      // 一帧的字段树（解码用）
  "identity":  {                 // 从解码结果中取关键值（路径表达式见 6.4）
    "device_id": "src_addr",
    "seq":       "seq"
  },
  "kafka_topic": "iot.up.dahua_fire",   // 缺省为 iot.up.{code}
  "replies":   { "<模板名>": { ...编码模板 } },   // 确认帧、下行指令的组包模板
  "rules":     [ ...应答规则 ]                    // 什么帧自动确认、什么帧交给下游回执
}
```

### 6.3 字段类型

每个字段是 `{ "name": "...", "type": "...", ...参数 }`。`name` 为输出 JSON 的键；省略 `name` 的字段只消费字节不输出（如保留字节）。

**基础类型**

| type | 参数 | 输出 |
|---|---|---|
| `u8` `u16` `u32` `u64` `i8` `i16` `i32` `i64` | `endian`: `big` \| `little`（多字节必填） | 数字 |
| `f32` `f64` | `endian` | 数字 |
| `bytes` | `len` | hex 字符串 |
| `ascii` | `len`；`trim`: 去掉尾部 `\0`/空格 | 字符串 |
| `bcd` | `len`；`trim_leading_zero` | 数字字符串 |
| `datetime` | `layout`：字节顺序，如 `["ss","mi","hh","dd","MM","yy"]`；`year_base`（默认 2000）；全 0 输出 `null` | ISO8601 字符串 |
| `bits` | 底层 `u8/u16/u32` + `endian`；`fields`: `[{name, bit, width}]` | 对象 |
| `raw` | 无：消费当前作用域剩余全部字节 | hex 字符串 |
| `skip` | `len` | 不输出 |

`len` 可以是常量，或引用前面字段的值：`{"ref": "data_len"}`，可带 `"add": n` 调整。

**数值后处理**（任意整数类型可选）：`scale`（乘系数，如 0.1）、`offset`、`enum`（值 → 文本映射，未命中输出原值）、`unit`（仅作为元数据输出到调试接口）。

**组合类型**

| type | 参数 | 说明 |
|---|---|---|
| `struct` | `fields`；可选 `len`（常量或 ref） | 有 `len` 时在该长度的子缓冲区内解析，结束后跳到边界（多余字节忽略并记 warning） |
| `repeat` | `item`（一个字段定义）；`count`（常量或 ref）或 `until_end: true` | 输出数组 |
| `switch` | `on`（ref）；`cases`: `{ "值": 字段定义 }`；`default`（缺省为 `raw`） | 按引用字段的值选择子结构 |
| `tlv` | `tag`: `{size, endian}`；`len`: `{size, endian}`；`count`（ref，可选，缺省为直到作用域结束）；`tags`: `{ "tag值": TagDef }` | 见 6.5 |

### 6.4 引用（ref）规则

- `ref` 按名字在**当前作用域及外层作用域**中查找已解析的字段（就近优先），如 `{"ref":"count"}`。
- 跨层可写路径：`header.app_len`。
- 只能引用**已解析**（在前面）的字段；定义编译时检查，前向引用视为配置错误。
- 被 `scale` / `enum` 处理过的字段，`ref` 取的是**原始整数值**。

### 6.5 TLV 定义

```jsonc
{
  "name": "data", "type": "tlv",
  "tag": {"size": 2, "endian": "little"},
  "len": {"size": 2, "endian": "little"},
  "tags": {
    "1":  {"name": "event",  "kind": "container", "tags": { "...": "..." }},  // 容器：L = 子 TLV 个数
    "17": {"name": "smoke_density", "kind": "leaf", "value": {"type": "u16", "endian": "little", "scale": 0.01}}, // 叶子：L = 字节数
    "20": {"name": "sn", "kind": "leaf", "value": {"type": "ascii"}}   // 叶子 value 未写 len 时取 L
  },
  "unknown": "raw"    // 未知 tag：按叶子处理（L 视为字节数），输出 {"tag": n, "raw": "hex"}
}
```

- `kind: container` 时，`len` 字段解释为**子 TLV 个数**，子 TLV 使用该 Tag 下的 `tags`（缺省继承外层 tag/len 宽度）。
- 也支持常规语义：`"len_means": "bytes"`（默认 leaf）/ `"count"`（默认 container），以兼容"容器 L 也是字节数"的其他厂商 TLV。
- 未知的容器 tag 无法判断边界：若某层 `tags` 中出现未知 tag，则**该层剩余字节整体输出为 raw**，并在信封 `warnings` 中记录，不中断整帧解析。
- 同一层出现重复 tag 时输出为数组。

### 6.6 分帧（transport.framing）

```jsonc
"transport": {
  "type": "tcp",
  "port": 9001,
  "framing": {
    "mode": "start_length",                 // 起始符 + 长度字段 + 结束符校验
    "start": "4040",                        // hex
    "end":   "2323",                        // 可选，用于校验
    "length_field": {"offset": 24, "size": 2, "endian": "little"},  // 相对帧起始
    "length_adjust": 30,                    // 帧总长 = 长度值 + 30
    "max_frame_len": 1024
  },
  "idle_timeout_secs": 300                  // 无数据断开；同时用作 Redis 路由 TTL 基准
}
```

`mode` 可选：
- `start_length`（上例，大华 / GB26875 用）；
- `delimited`：仅靠起止符切分，可配置 `escape`（如 `{"7d02":"7e","7d01":"7d"}`）—— 用于 JT808 一类有转义的协议；
- `fixed`：固定长度帧。

分帧器行为：
- 在缓冲中查找 `start`，之前的垃圾字节丢弃（计数 + 日志）；
- 长度不足时等待更多数据（半包）；
- 长度超过 `max_frame_len`、或结束符不匹配：丢弃这一个起始符，**从下一个字节重新查找起始符**（重同步），不断开连接；
- 连接缓冲区上限 = `max_frame_len × 4`，超过则断开。

### 6.7 校验（checksum）

```jsonc
"checksum": {"algo": "sum8", "from": 2, "to_end": -3, "at_end": -3}
```
- `algo`：`sum8`、`xor8`、`crc16_modbus`、`crc16_ccitt`、`crc32`（可扩展）；多字节结果需 `endian`。
- `from` 为相对帧起始的偏移；`to_end` 为相对帧末尾的偏移（不含）；`at_end` 为校验值所在位置。
- 校验失败：按协议规定**丢弃不应答**（等待设备重发），记日志与指标，并发送到错误 topic（§7.4）。
- 编码时同一配置用于**自动计算**校验值。

### 6.8 大华协议完整示例（节选）

```jsonc
{
  "transport": { "type": "tcp", "port": 9001,
    "framing": {"mode":"start_length","start":"4040","end":"2323",
                "length_field":{"offset":24,"size":2,"endian":"little"},
                "length_adjust":30,"max_frame_len":1024},
    "idle_timeout_secs": 300 },
  "checksum": {"algo":"sum8","from":2,"to_end":-3,"at_end":-3},
  "frame": [
    {"type":"skip","len":2},
    {"name":"seq","type":"u16","endian":"little"},
    {"name":"version","type":"bytes","len":2},
    {"name":"time","type":"datetime","layout":["ss","mi","hh","dd","MM","yy"]},
    {"name":"src_addr","type":"bytes","len":6},
    {"name":"dst_addr","type":"bytes","len":6},
    {"name":"app_len","type":"u16","endian":"little"},
    {"name":"cmd","type":"u8","enum":{"1":"control","2":"send","3":"ack","4":"request","5":"response","6":"deny"}},
    {"name":"app","type":"struct","len":{"ref":"app_len"},"fields":[
      {"name":"type_flag","type":"u8"},
      {"name":"obj_count","type":"u8"},
      {"name":"objects","type":"switch","on":"type_flag","cases":{
        "135": {"type":"repeat","count":{"ref":"obj_count"},"item":{"type":"struct","fields":[
          {"name":"sys_type","type":"u8"},
          {"name":"sys_addr","type":"u8"},
          {"name":"part_type","type":"u8"},
          {"name":"part_addr","type":"struct","fields":[
            {"name":"loop","type":"u16","endian":"little"},
            {"name":"node","type":"u16","endian":"little"}]},
          {"name":"data_len","type":"u16","endian":"little"},
          {"name":"data","type":"struct","len":{"ref":"data_len"},"fields":[
            {"name":"tlv","type":"tlv","tag":{"size":2,"endian":"little"},"len":{"size":2,"endian":"little"},
             "tags":{ "...": "按《数据类型总表》配置" }, "unknown":"raw"}]},
          {"name":"time","type":"datetime","layout":["ss","mi","hh","dd","MM","yy"]}
        ]}}
      },"default":{"type":"raw"}}
    ]},
    {"type":"skip","len":3}
  ],
  "identity": {"device_id":"src_addr","seq":"seq"},
  "replies": {
    "ack": {"frame_ref": "frame", "values": {
      "seq": "$req.seq", "version": "$req.version", "time": "$now",
      "src_addr": "$req.dst_addr", "dst_addr": "$req.src_addr",
      "app_len": "$auto.len(app)", "cmd": 3, "app": null }}
  },
  "rules": [
    {"when": {"cmd": [2], "app.type_flag": [135]}, "ack": "auto", "reply": "ack"},
    {"when": {"cmd": [2]}, "ack": "auto", "reply": "ack"},
    {"when": {"cmd": [3, 5, 6]}, "ack": "none"}
  ]
}
```

> 说明：上例中"大小端、字段宽度"取自大华协议 v1.04 图 2.1 与图 2.2.4.10-1；版本号字段含义（主 / 次版本各 1B）为 2B bytes 简化处理。各类型标志的信息对象结构需对照协议文档逐一配置，属于配置工作而非开发工作。

### 6.9 编码模板（replies）

编码复用解码用的字段树，给每个字段提供值：

- `"frame_ref": "frame"` 表示使用与解码相同的帧结构；也可内联一份独立的字段树（某些下行帧结构与上行不同）。
- 值来源：
  - 常量：`3`、`"FFFFFFFFFFFF"`（bytes 用 hex）
  - `$req.<路径>`：触发这次回复的上行帧中的字段。自动确认时就是当前帧；**下游回执时**，按 `body.seq`（或模板指定的 `req_seq` 来源）在该连接的"最近帧缓存"中查找原上行帧（与去重窗口共用，见 §7.3）。因为下行请求总会被转发到持有连接的实例，缓存一定在本机。找不到（已过窗口）→ 返回 `request_not_found` 错误。这样下游只需提交 `seq` 和业务参数，不需要处理地址、版本等字节格式字段。
  - `$conn.<路径>`：该连接最近一帧上行的解码结果（用于平台主动下发指令时取设备地址、协议版本等）；连接上尚无帧时编码失败。
  - `$body.<路径>`：下游 HTTP 请求中提交的参数（下行用）
  - `$now`：当前时间（按字段的 datetime 布局编码）
  - `$auto.len(<字段>)`：某字段编码后的字节长度
  - `$auto.seq`：本连接的下行流水号计数器（见 §8.3）
  - `null`：该字段（struct / repeat 等）为空，长度为 0
- `skip` 字段编码为 0 填充；起止符、校验和由 `framing` / `checksum` 自动写入。
- 引用的值缺失或类型不符：编码失败，返回明确错误（字段路径 + 原因）。
- **编码器与解码器对称，一期即覆盖全部字段类型**：
  - `switch`：按 `on` 引用字段的值（来自 values）选分支；
  - `repeat`：输入为数组，`count` 引用的字段若未显式给值则自动填数组长度；
  - `struct` 的 `len` 引用字段、TLV 的 L（叶子填字节数、容器填子项个数）自动计算；
  - `enum` 接受文本或原值，`scale`/`offset` 做反向换算（四舍五入到整数，溢出报错）。
  - 因此控制、查询等带信息对象的下行指令也只需要写配置，不需要写代码。

### 6.10 应答规则（rules）

按顺序匹配第一条命中的规则：
- `when`：字段路径 → 允许值列表（匹配**原始值**），全部满足才命中；空 `when` 匹配一切。
- `ack`：
  - `auto`：解析成功后立即用 `reply` 模板回复；
  - `downstream`：不自动回复，信封中标记 `ack_mode: "downstream"`，由下游通过 HTTP 下发；
  - `none`：不回复（如设备发来的确认、应答）。
- 未命中任何规则：`none`。

## 7. 上行流程

### 7.1 私有 TCP

1. 启动时为每个 `enabled` 且 `transport=tcp` 的协议在其 `port` 上监听（端口冲突 → 该协议启动失败，见 §10）。
2. 每个连接一个 tokio task，`Framed<TcpStream, ProtocolFramer>`。
3. 每帧：校验 → 解码 → 提取 `device_id` / `seq` → 绑定连接（§8.2）→ 去重（§7.3）→ 按 rules 决定是否自动确认 → 发 Kafka。
   - **先发 Kafka（等待 broker 确认）再发自动确认帧**：保证"设备收到确认"意味着"数据已进 Kafka"。Kafka 发送失败则不确认，依赖设备重发。
4. 解码部分失败（某段落入 raw / 有 warning）不影响确认，信封中带 `warnings`。
5. **校验通过但解码出错**（如 `struct` 长度越界、引用值非法）：
   - 出错节点及其所在作用域的剩余字节降级为 `raw`，记 warning，**不中断整帧**。头部这类固定长度字段在长度合法的帧里不会失败，所以 `seq`、`device_id`、`cmd` 总能拿到，可以照常按规则确认并上报 Kafka。
   - 如果连 `identity` 字段都取不到（配置本身有问题），帧进入 `iot.error`，不确认、不上报上行 topic。

### 7.2 MQTT

```jsonc
"transport": {
  "type": "mqtt",
  "subscribe": "fire/+/up",              // 实际订阅 $share/iot-server/fire/+/up
  "device_id_from": {"topic_level": 1},  // 或 {"field": "sn"} 从解码结果取
  "payload": "binary",                   // binary：用 frame 解码；json：原样放进 data
  "downlink_topic": "fire/{device_id}/down",
  "qos": 1
}
```
- EMQX 连接参数（地址、账号、client_id 前缀）在 `iot-server` 的静态配置文件里，不在数据库。
- 多实例使用同一共享订阅组 `iot-server`，EMQX 自动分摊。
- MQTT 设备不写 Redis 路由；协议级确认如需要，同样按 rules 编码后 publish 到 `downlink_topic`。
- 去重：依赖 QoS1 + 信封中的 `seq`，由下游幂等处理（MQTT 不做本地去重）。

### 7.3 去重（私有 TCP）

- 每个连接维护最近 64 个已处理 `seq` 及时间（60 秒窗口），可通过协议配置 `dedupe` 覆盖或关闭。
- 对 `ack: auto` 的帧：重复帧**仍回复确认**（设备需要），但**不再发 Kafka**。
- 对 `ack: downstream` 的帧：重复帧**照样发 Kafka**，信封标记 `duplicate: true`。原因：如果下游的回执丢了，设备会一直重发，必须让下游有机会重新回执。下游按 `(protocol, device_id, seq)` 幂等。
- 设备断线后重连到其他实例时的重复无法本地识别，由下游按同样的键幂等兜底。

### 7.4 Kafka 消息格式

上行 topic：`definition.kafka_topic`（缺省 `iot.up.{code}`）。消息 key = `device_id`（保证单设备有序）。

```jsonc
{
  "msg_id": "01J...ULID",
  "protocol": "dahua_fire_v104",
  "transport": "tcp",
  "device_id": "000123456789",
  "seq": 1234,
  "instance_id": "iot-1",
  "conn_id": "c-8f3a...",
  "received_at": "2026-12-17T10:00:00.123Z",
  "ack_mode": "auto",            // auto | downstream | none
  "duplicate": false,
  "raw": "4040....2323",         // 整帧 hex，供下游兜底解析与排查
  "data": { ... 解码后的字段树 ... },
  "warnings": ["app.objects[0].data.tlv: unknown container tag 0x0099, rest as raw"]
}
```

其他 topic（名称可在静态配置中改）：
- `iot.error`：分帧 / 校验失败的帧（含 `raw`、原因、连接信息），用于排查，量大时可关闭。
- `iot.event`：设备上下线事件 `{type: online|offline, protocol, device_id, instance_id, conn_id, at, reason}`。

## 8. 下行流程与连接路由

### 8.1 HTTP API（对下游）

下游只访问**负载均衡后的统一地址**，任意实例均可处理。所有接口需 `Authorization: Bearer <token>`（静态配置）。

```
POST /api/v1/send
{
  "protocol": "dahua_fire_v104",
  "device_id": "000123456789",
  "reply": "ack",                     // replies 中的模板名
  "body": { "seq": 1234, ... }        // 供模板 $body.* 引用
}
→ 200 { "status": "sent",    "instance_id": "iot-2", "seq": 1234, "bytes": "4040...2323" }
→ 200 { "status": "offline" }                        // Redis 无记录 / 目标实例不可达 / 连接已断
→ 400 { "status": "encode_error", "error": "app_len: ..." }
→ 404 { "status": "unknown_protocol" }
```

- "sent" 表示已写入 TCP socket（或已 publish 到 EMQX），**不代表设备已收到**；设备的确认 / 应答会作为上行消息进入 Kafka，下游用返回的 `seq` 关联。
- 下行超时重发由下游负责。

### 8.2 Redis 连接路由

- Key：`iot:conn:{protocol}:{device_id}`
- Value：`{instance_id}|{internal_http_addr}|{conn_id}`
- TTL：`idle_timeout_secs × 2`。设备每次上行时续期（同一连接最多每 `TTL/3` 续期一次，减少写入）。
- 绑定：连接上**第一个成功解码**的帧确定 `device_id`，写 Redis（直接覆盖：新连接永远胜出）。如同一连接后续帧 `device_id` 变化，重新绑定并记 warning。
- 同一实例内若同一设备已有旧连接：关闭旧连接（设备重连后旧 socket 常常还没超时）。
- 解绑：连接断开时，用 Lua **比较 `conn_id` 后删除**，避免误删设备已在其他实例上建立的新记录。
- 实例优雅退出：关闭所有连接（按上面规则解绑）。实例崩溃：靠 TTL 过期；在过期前的下行请求会转发失败 → 返回 `offline`。
- `internal_http_addr` 来自静态配置 `advertise_addr`（如 K8s 中注入 Pod IP），不自动探测。

### 8.3 转发与下发

1. 收到 `/api/v1/send` 的实例查 Redis：
   - 无记录 → `offline`；
   - 实例是自己 → 本地发送；
   - 其他实例 → `POST http://{addr}/internal/v1/send`（同样的 body + 内部 token + 头 `X-Iot-Forwarded: 1`），超时 3 秒，把对方结果原样返回；连接失败 → `offline`。
2. `/internal/v1/send` **只在本地发送，不再转发**（防止循环）；本地找不到 `conn_id` 对应连接 → `offline`。
3. 本地发送：按协议的 reply 模板编码 → 通过该连接的写通道发送（与自动确认共用同一写通道，保证不交错）。
4. 下行流水号：模板用 `$auto.seq` 时，使用该连接的计数器（从 1 开始，2B 满值回绕到 0），返回给调用方；也可由下游在 body 中指定。
5. MQTT 协议：任意实例直接编码后 publish 到 `downlink_topic`，不查 Redis。

### 8.4 调试与校验 API（供 Web 配置项目）

```
POST /api/v1/debug/validate   { "definition": {...} }                       → 编译结果 / 错误列表（字段路径 + 原因）
POST /api/v1/debug/decode     { "definition": {...} | "protocol": "code", "hex": "4040..." }
                              → 解码结果 + 逐字段明细 [{path, offset, len, raw_hex, value}] + warnings / 错误位置
POST /api/v1/debug/encode     { "definition" | "protocol", "reply": "ack", "req_hex"?, "body"? } → hex
GET  /api/v1/schema           → 协议定义的 JSON Schema（由 iot-codec 生成），供 Web 项目做表单与校验
```
调试接口不访问 Redis / Kafka，无副作用。Web 项目保存配置前应先调用 `validate`。

## 9. 静态配置（iot-server 自身）

TOML 文件 + 环境变量覆盖（`IOT__KAFKA__BROKERS` 形式）：

```toml
instance_id    = "iot-1"
http_bind      = "0.0.0.0:8080"
advertise_addr = "10.0.0.12:8080"
api_token      = "..."
internal_token = "..."

[mysql]  url = "mysql://..."
[kafka]  brokers = "..."; error_topic = "iot.error"; event_topic = "iot.event"
[redis]  url = "redis://..."
[mqtt]   host = "..."; port = 1883; username = "..."; password = "..."; client_id_prefix = "iot-server"; share_group = "iot-server"
```

## 10. 启动、错误处理与可观测性

- 启动顺序：读静态配置 → 连 MySQL 加载 `enabled` 协议 → 逐个编译校验 → 连 Redis / Kafka / EMQX → 启动 HTTP → 启动各协议监听 / 订阅。
- **单个协议定义无效或端口冲突**：跳过该协议，记 ERROR 日志，其余协议正常启动（满足反目标"一个配置写错拖垮全部"）。`GET /health` 中列出每个协议的状态。
- MySQL / Redis / Kafka 启动时不可用：启动失败退出（由进程管理器重启）。运行中 Redis 不可用：上行继续（路由写入失败记日志），下行返回 503。Kafka 不可用：不发自动确认（见 §7.1），设备会重发。
- 日志：`tracing`，结构化字段带 `protocol`、`device_id`、`conn_id`。
- 指标（Prometheus `/metrics`）：连接数、帧速率、解码失败 / 校验失败 / 垃圾字节计数、Kafka 发送延迟与失败、下行请求结果分布、转发次数。

## 11. 技术选型

| 用途 | crate | 备注 |
|---|---|---|
| 异步运行时 / 分帧 | `tokio`、`tokio-util`（codec）、`bytes` | |
| HTTP 服务 / 转发客户端 | `axum`、`reqwest` | |
| MySQL | `sqlx`（mysql） | |
| Kafka | `rdkafka` | 依赖 librdkafka，生产级最成熟；构建需 cmake。若希望纯 Rust 可换 `rskafka`，由实现者评估 |
| Redis | `redis`（tokio + ConnectionManager） | Lua 比较删除 |
| MQTT 客户端 | `rumqttc` | 共享订阅 |
| JSON / Schema | `serde`、`serde_json`、`schemars` | |
| 校验算法 | `crc` | sum8 / xor8 手写 |
| 日志 / 指标 | `tracing`、`metrics` + prometheus exporter | |
| ID | `ulid` 或 `uuid` | |

## 12. 测试策略

- `iot-codec` 单元测试（重点）：
  - 用大华协议文档中的帧格式构造真实报文：注册帧、确认帧、通用数据帧（含嵌套 TLV、未知 tag）；
  - 分帧：粘包、半包、帧前垃圾、数据中出现 `##` / `@@`、长度超限后的重同步；
  - 每种字段类型的边界（大小端、BCD、datetime 全 0、bits、scale、enum）；
  - 编码 → 解码往返一致；校验和自动计算正确；
  - 定义校验：前向引用、未知类型、缺失参数都给出带路径的错误。
- `iot-server` 集成测试：本地 docker-compose（MySQL、Kafka、Redis、EMQX）下，模拟设备连接 → 断言 Kafka 消息与收到的确认帧；两个实例下验证下行转发与重连后的路由抢占。

## 13. 留给实现者决定

- 解释器内部表示（编译后的 IR）与性能优化方式。
- `rdkafka` 与 `rskafka` 的最终选择。
- 去重窗口的具体数据结构。
- 指标命名、日志格式细节。
- migration 工具（sqlx migrate 或纯 SQL 文件）。
- `bits`、`datetime` 等类型参数的最终命名（保持 JSON Schema 自描述即可）。

## 14. 待确认 / 已做的默认决定

以下是讨论中未明确、由设计者先行决定的点，评审时请重点确认：

1. 先写 Kafka 成功、再发自动确认（§7.1）。
2. 下行超时重发由下游负责，iot-server 不做（§8.1）。
3. `ack: downstream` 的帧重复时照样上报并标记 `duplicate`（§7.3）。
4. 单个协议配置错误只跳过该协议，不阻止服务启动（§10）。
5. 额外提供 `iot.error`、`iot.event`（上下线）两个 topic（§7.4）。
6. Redis key 包含协议编码，即不同协议的 device_id 互不冲突（§8.2）。
7. 同一设备新连接覆盖旧连接，同实例内旧连接被关闭（§8.2）。
8. 调试 / 校验 / Schema 接口由 iot-server 提供，Web 项目调用（§8.4）。
9. 下游回执所需的原帧字段，由持有连接的实例按 `seq` 从"最近帧缓存"中取（`$req.*`），下游只交 `seq` 和业务参数（§6.9）。
10. 编码器与解码器对称，一期覆盖全部字段类型（§6.9）。
11. 帧体解码出错时降级为 raw 并照常确认；连身份字段都取不到才进 `iot.error`（§7.1）。
12. **规模**：单实例设计目标为大几千连接（已在现有 Java/Netty 版本验证），采用逐帧等 Kafka 确认、连接内串行处理的简单模型。
13. **设备准入**：设备连接不做白名单校验（与现有版本保持一致），设备 ID 唯一性由业务层保证；心跳超时后清理连接与 Redis 路由。
14. **协议配置来源**：不迁移现有 Java 版本的配置，采用新的 JSON Schema，通过 Web 配置页面从头配置（可视化程度更高）。
