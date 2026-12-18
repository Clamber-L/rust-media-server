//! 协议定义的数据结构
//!
//! 对应设计文档 §6.2 ~ §6.9

use serde::{Deserialize, Serialize};
use schemars::JsonSchema;
use std::collections::HashMap;

/// 完整的协议定义（从 MySQL definition 字段加载）
#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct ProtocolDefinition {
    /// 传输层配置
    pub transport: TransportConfig,

    /// 校验和配置（可选）
    #[serde(skip_serializing_if = "Option::is_none")]
    pub checksum: Option<ChecksumConfig>,

    /// 帧结构字段树
    pub frame: Vec<FieldDefinition>,

    /// 身份字段提取路径
    pub identity: IdentityConfig,

    /// Kafka topic（缺省为 iot.up.{code}）
    #[serde(skip_serializing_if = "Option::is_none")]
    pub kafka_topic: Option<String>,

    /// 应答模板
    #[serde(default)]
    pub replies: HashMap<String, ReplyTemplate>,

    /// 应答规则
    #[serde(default)]
    pub rules: Vec<ReplyRule>,
}

/// 传输层配置
#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
#[serde(tag = "type", rename_all = "lowercase")]
pub enum TransportConfig {
    Tcp(TcpTransport),
    Mqtt(MqttTransport),
}

#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct TcpTransport {
    pub port: u16,
    pub framing: FramingConfig,
    #[serde(default = "default_idle_timeout")]
    pub idle_timeout_secs: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct MqttTransport {
    pub subscribe: String,
    pub device_id_from: DeviceIdSource,
    pub payload: MqttPayloadFormat,
    pub downlink_topic: String,
    #[serde(default = "default_qos")]
    pub qos: u8,
}

#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
#[serde(rename_all = "snake_case")]
pub enum MqttPayloadFormat {
    Binary,
    Json,
}

#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
#[serde(untagged)]
pub enum DeviceIdSource {
    TopicLevel { topic_level: usize },
    Field { field: String },
}

fn default_idle_timeout() -> u64 {
    300
}

fn default_qos() -> u8 {
    1
}

/// 分帧配置
#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct FramingConfig {
    /// 分帧模式
    pub mode: FramingMode,
    /// 最大帧长度
    #[serde(default = "default_max_frame_len")]
    pub max_frame_len: usize,
}

#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
#[serde(tag = "mode", rename_all = "snake_case")]
pub enum FramingMode {
    /// 起始符 + 长度字段 + 结束符校验（大华、GB26875）
    StartLength {
        start: String,  // hex
        #[serde(skip_serializing_if = "Option::is_none")]
        end: Option<String>,  // hex
        length_field: LengthField,
        length_adjust: i32,
    },
    /// 起止符分隔，支持转义（JT808）
    Delimited {
        start: String,
        end: String,
        #[serde(skip_serializing_if = "Option::is_none")]
        escape: Option<HashMap<String, String>>,
    },
    /// 固定长度
    Fixed {
        length: usize,
    },
}

#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct LengthField {
    pub offset: usize,
    pub size: usize,
    pub endian: Endian,
}

fn default_max_frame_len() -> usize {
    1024
}

/// 校验和配置
#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct ChecksumConfig {
    pub algo: ChecksumAlgo,
    pub from: usize,
    pub to_end: i32,
    pub at_end: i32,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub endian: Option<Endian>,
}

#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
#[serde(rename_all = "snake_case")]
pub enum ChecksumAlgo {
    Sum8,
    Xor8,
    Crc16Modbus,
    Crc16Ccitt,
    Crc32,
}

/// 字节序
#[derive(Debug, Clone, Copy, Serialize, Deserialize, JsonSchema)]
#[serde(rename_all = "lowercase")]
pub enum Endian {
    Big,
    Little,
}

/// 身份字段配置
#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct IdentityConfig {
    pub device_id: String,
    pub seq: String,
}

/// 字段定义（核心，递归结构）
#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct FieldDefinition {
    #[serde(skip_serializing_if = "Option::is_none")]
    pub name: Option<String>,
    #[serde(flatten)]
    pub field_type: FieldType,
}

#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
#[serde(tag = "type", rename_all = "snake_case")]
pub enum FieldType {
    // 基础整数类型
    U8(IntegerField),
    U16(IntegerField),
    U32(IntegerField),
    U64(IntegerField),
    I8(IntegerField),
    I16(IntegerField),
    I32(IntegerField),
    I64(IntegerField),

    // 浮点类型
    F32(FloatField),
    F64(FloatField),

    // 字节类型
    Bytes(BytesField),
    Ascii(AsciiField),
    Bcd(BcdField),

    // 时间类型
    Datetime(DatetimeField),

    // 位域
    Bits(BitsField),

    // 特殊类型
    Raw,
    Skip(SkipField),

    // 组合类型
    Struct(StructField),
    Repeat(RepeatField),
    Switch(SwitchField),
    Tlv(TlvField),
}

#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct IntegerField {
    #[serde(skip_serializing_if = "Option::is_none")]
    pub endian: Option<Endian>,

    // 数值后处理
    #[serde(skip_serializing_if = "Option::is_none")]
    pub scale: Option<f64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub offset: Option<i64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub r#enum: Option<HashMap<String, String>>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub unit: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct FloatField {
    pub endian: Endian,
}

#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct BytesField {
    pub len: LengthSpec,
}

#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct AsciiField {
    pub len: LengthSpec,
    #[serde(default)]
    pub trim: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct BcdField {
    pub len: LengthSpec,
    #[serde(default)]
    pub trim_leading_zero: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct DatetimeField {
    pub layout: Vec<String>,
    #[serde(default = "default_year_base")]
    pub year_base: u32,
}

fn default_year_base() -> u32 {
    2000
}

#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct BitsField {
    pub base: String,  // u8, u16, u32
    #[serde(skip_serializing_if = "Option::is_none")]
    pub endian: Option<Endian>,
    pub fields: Vec<BitField>,
}

#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct BitField {
    pub name: String,
    pub bit: u8,
    pub width: u8,
}

#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct SkipField {
    pub len: LengthSpec,
}

#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct StructField {
    #[serde(skip_serializing_if = "Option::is_none")]
    pub len: Option<LengthSpec>,
    pub fields: Vec<FieldDefinition>,
}

#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct RepeatField {
    pub item: Box<FieldDefinition>,
    #[serde(flatten)]
    pub count: RepeatCount,
}

#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
#[serde(untagged)]
pub enum RepeatCount {
    Count { count: LengthSpec },
    UntilEnd { until_end: bool },
}

#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct SwitchField {
    pub on: FieldRef,
    pub cases: HashMap<String, FieldDefinition>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub default: Option<Box<FieldDefinition>>,
}

#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct TlvField {
    pub tag: TlvSize,
    pub len: TlvSize,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub count: Option<FieldRef>,
    pub tags: HashMap<String, TlvTagDef>,
    #[serde(default = "default_unknown_strategy")]
    pub unknown: UnknownStrategy,
}

#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct TlvSize {
    pub size: usize,
    pub endian: Endian,
}

#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct TlvTagDef {
    pub name: String,
    pub kind: TlvKind,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub value: Option<Box<FieldDefinition>>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub tags: Option<HashMap<String, TlvTagDef>>,
}

#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
#[serde(rename_all = "lowercase")]
pub enum TlvKind {
    Leaf,
    Container,
}

#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
#[serde(rename_all = "snake_case")]
pub enum UnknownStrategy {
    Raw,
    Skip,
}

fn default_unknown_strategy() -> UnknownStrategy {
    UnknownStrategy::Raw
}

/// 长度规格（常量或引用）
#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
#[serde(untagged)]
pub enum LengthSpec {
    Constant(usize),
    Reference(FieldRef),
}

/// 字段引用
#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct FieldRef {
    pub r#ref: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub add: Option<i32>,
}

/// 应答模板
#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct ReplyTemplate {
    pub frame_ref: String,
    pub values: HashMap<String, ValueSource>,
}

/// 值来源
#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
#[serde(untagged)]
pub enum ValueSource {
    Constant(serde_json::Value),
    Reference(String),  // $req.*, $conn.*, $body.*, $now, $auto.*
}

/// 应答规则
#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct ReplyRule {
    #[serde(skip_serializing_if = "Option::is_none")]
    pub when: Option<HashMap<String, Vec<serde_json::Value>>>,
    pub ack: AckMode,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub reply: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
#[serde(rename_all = "lowercase")]
pub enum AckMode {
    Auto,
    Downstream,
    None,
}
