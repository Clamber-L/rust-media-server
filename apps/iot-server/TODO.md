# iot-server 开发 TODO

## 阶段 1：核心编解码（iot-codec）- 最高优先级

### framing.rs - 分帧器
- [ ] 实现 StartLength 模式（大华、GB26875）
  - [ ] 查找起始符
  - [ ] 读取长度字段（支持大小端）
  - [ ] 应用长度调整（length_adjust）
  - [ ] 校验结束符
  - [ ] 重同步（遇错从下一字节继续查找）
- [ ] 实现 Delimited 模式（JT808）
  - [ ] 起止符分隔
  - [ ] 转义处理
- [ ] 实现 Fixed 模式
- [ ] 半包处理（等待更多数据）
- [ ] 垃圾字节统计
- [ ] 单元测试（粘包、半包、垃圾、重同步）

### checksum.rs - 校验和
- [ ] 实现 sum8 ✅（已有骨架）
- [ ] 实现 xor8 ✅（已有骨架）
- [ ] 实现 crc16_modbus（使用 crc crate）
- [ ] 实现 crc16_ccitt
- [ ] 实现 crc32
- [ ] 支持大小端
- [ ] 单元测试（已知输入输出对）

### decoder.rs - 解码器
- [ ] 基础类型解码
  - [ ] u8/u16/u32/u64（大小端）
  - [ ] i8/i16/i32/i64
  - [ ] f32/f64
  - [ ] bytes（固定长度、引用长度）
  - [ ] ascii（trim 支持）
  - [ ] bcd（去前导零）
  - [ ] datetime（自定义布局）
  - [ ] bits（位域提取）
- [ ] 组合类型解码
  - [ ] struct（有界/无界）
  - [ ] repeat（固定次数 / until_end）
  - [ ] switch（按值分支）
  - [ ] tlv（嵌套、容器/叶子、未知 tag 处理）
- [ ] 数值后处理
  - [ ] scale（乘系数）
  - [ ] offset（偏移）
  - [ ] enum（映射）
- [ ] 引用机制
  - [ ] ref 解析（当前作用域、外层作用域）
  - [ ] 路径解析（如 header.app_len）
  - [ ] 前向引用检测
- [ ] 降级处理
  - [ ] 遇错输出 raw + warning
  - [ ] 不中断整帧解析
- [ ] 单元测试
  - [ ] 每种字段类型
  - [ ] 大华协议示例帧

### encoder.rs - 编码器
- [ ] 基础类型编码（与 decoder 对称）
- [ ] 组合类型编码
- [ ] 值来源解析
  - [ ] $req.* 从原帧取值
  - [ ] $conn.* 从连接最近帧取值
  - [ ] $body.* 从下游参数取值
  - [ ] $now 当前时间
  - [ ] $auto.len() 自动计算长度
  - [ ] $auto.seq 自动流水号
- [ ] 自动计算
  - [ ] struct/repeat 的 len 字段
  - [ ] tlv 的 L 字段
  - [ ] 校验和
- [ ] enum 反向映射
- [ ] scale/offset 反向计算
- [ ] 单元测试
  - [ ] 编码 → 解码往返一致
  - [ ] 大华协议确认帧

### definition.rs - 定义校验
- [ ] 编译时校验
  - [ ] 前向引用检测
  - [ ] 类型参数完整性
  - [ ] enum 映射重复检测
- [ ] 返回带路径的错误信息

## 阶段 2：TCP 接入（iot-server/tcp）

### listener.rs
- [ ] 为每个 TCP 协议启动监听
- [ ] 端口冲突处理（跳过该协议，记日志）
- [ ] 连接接受循环
- [ ] 为每个连接 spawn task

### connection.rs
- [ ] Framed<TcpStream, ProtocolFramer> 集成
- [ ] 完整流程
  - [ ] 分帧 → 校验 → 解码
  - [ ] 提取 device_id/seq
  - [ ] 绑定连接到 Redis
  - [ ] 去重（64 个 seq 窗口，60 秒）
  - [ ] 按规则自动确认
  - [ ] 发送到 Kafka
- [ ] 错误处理
  - [ ] 校验失败：丢弃不应答，记日志
  - [ ] 解码出错：降级 raw + warning
  - [ ] identity 取不到：进 iot.error
- [ ] 下行发送通道
- [ ] 优雅断开
- [ ] 超时断开

### registry.rs
- [ ] 本地连接表完善
- [ ] 下行发送通道管理
- [ ] 同设备旧连接关闭

## 阶段 3：MQTT 接入（iot-server/mqtt）

### client.rs
- [ ] 共享订阅（$share/{group}/{topic}）
- [ ] 事件循环优化
- [ ] 解码逻辑
  - [ ] binary 模式：用 frame 解码
  - [ ] json 模式：原样放入 data
- [ ] device_id 提取
  - [ ] 从 topic level 提取
  - [ ] 从解码结果提取
- [ ] 发送到 Kafka
- [ ] 下行 publish

## 阶段 4：Kafka 集成（iot-server/kafka）

### producer.rs
- [ ] 解决 Windows 编译问题
  - [ ] 方案 A：使用预编译的 librdkafka
  - [ ] 方案 B：切换到纯 Rust 的 rskafka
- [ ] 信封格式实现（msg_id, protocol, device_id, seq, data, warnings...）
- [ ] 批量发送优化
- [ ] 失败重试
- [ ] 指标统计

## 阶段 5：Redis 路由（iot-server/redis）

### router.rs
- [ ] TTL 续期优化（最多每 TTL/3 续期一次）
- [ ] 同设备抢占逻辑
- [ ] 实例崩溃后的 TTL 过期处理
- [ ] Lua 脚本测试

## 阶段 6：HTTP 接口（iot-server/http）

### handlers.rs
- [ ] `/api/v1/send` 实现
  - [ ] Redis 路由查询
  - [ ] 本机发送（编码 + 写连接）
  - [ ] 他机转发（HTTP POST /internal/v1/send）
  - [ ] MQTT 发送（直接 publish）
  - [ ] 返回结果（sent / offline）
- [ ] `/internal/v1/send` 实现
  - [ ] 检查内部 token
  - [ ] 只本地发送，不再转发
- [ ] 调试接口
  - [ ] `/api/v1/debug/validate`
  - [ ] `/api/v1/debug/decode`（带字段明细）
  - [ ] `/api/v1/debug/encode`
  - [ ] `/api/v1/schema`（JSON Schema 导出）
- [ ] Token 认证中间件
- [ ] 错误响应标准化

## 阶段 7：主流程集成（iot-server/main.rs）

- [ ] 配置加载（TOML + 环境变量）
- [ ] MySQL 连接池
- [ ] 协议加载与编译
- [ ] Redis 连接
- [ ] Kafka 生产者初始化
- [ ] MQTT 客户端启动（如有 MQTT 协议）
- [ ] HTTP 服务启动
- [ ] TCP 监听器启动（每个协议一个）
- [ ] 优雅退出
  - [ ] 信号处理（SIGTERM / SIGINT）
  - [ ] 关闭所有监听器
  - [ ] 关闭所有连接
  - [ ] 解绑 Redis 路由
  - [ ] 等待 Kafka 刷新
- [ ] 健康检查返回协议状态

## 阶段 8：可观测性

### 日志
- [ ] 结构化字段（protocol, device_id, conn_id）
- [ ] 日志级别配置
- [ ] 垃圾字节、校验失败、解码失败记录

### 指标（Prometheus）
- [ ] 连接数（按协议）
- [ ] 帧速率（按协议）
- [ ] 解码成功/失败计数
- [ ] 校验失败计数
- [ ] 垃圾字节计数
- [ ] Kafka 发送延迟分布
- [ ] Kafka 发送失败计数
- [ ] 下行请求结果分布（sent/offline）
- [ ] 实例间转发次数

### 事件 Topic
- [ ] iot.error（分帧、校验失败的帧）
- [ ] iot.event（设备上下线事件）

## 阶段 9：测试

### 单元测试
- [x] iot-codec 编译通过
- [ ] framing 测试（粘包、半包、重同步）
- [ ] decoder 测试（所有字段类型、大华示例）
- [ ] encoder 测试（往返一致）
- [ ] checksum 测试

### 集成测试
- [ ] docker-compose 环境
- [ ] 模拟设备连接
- [ ] 验证 Kafka 消息格式
- [ ] 验证自动确认
- [ ] 验证下行转发
- [ ] 验证多实例路由抢占

### 性能测试
- [ ] 单实例吞吐量
- [ ] 多实例负载均衡
- [ ] 解析延迟分布

## 阶段 10：部署与文档

- [ ] Dockerfile
- [ ] Kubernetes YAML
- [ ] 部署文档
- [ ] 运维手册（监控、告警、故障排查）
- [ ] API 文档完善
- [ ] 配置协议示例（大华、GB26875）

## 技术债务

- [ ] 处理 Windows 下 rdkafka 编译问题
- [ ] 未使用变量/导入的警告清理
- [ ] 错误处理优化（更细粒度的错误类型）
- [ ] 性能优化（零拷贝、池化）

## 优先级说明

**P0（必须）：** 阶段 1、2、4（除 Windows Kafka）、5、6、7  
**P1（重要）：** 阶段 3、8、9  
**P2（可选）：** 阶段 10、Windows Kafka 支持、性能优化  

建议先完成 P0，系统能跑通基本流程（TCP 私有协议接入），再补充 P1（MQTT、监控、测试）。
