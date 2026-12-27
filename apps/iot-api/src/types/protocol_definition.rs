use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use validator::Validate;

/// 协议完整定义 - 基于实际使用的格式
#[derive(Debug, Clone, Serialize, Deserialize, Validate, Eq, PartialEq)]
pub struct ProtocolDefinition {
    /// 帧字段定义列表
    #[validate(length(min = 1, max = 100))]
    pub frame: Vec<FrameField>,

    /// 校验和配置
    pub checksum: Option<ChecksumConfig>,

    /// 身份标识配置
    pub identity: Option<IdentityConfig>,

    /// 传输层配置
    pub transport: TransportConfig,

    /// 规则列表（可选，用于数据处理规则）
    pub rules: Option<Vec<String>>,

    /// 回复消息定义（可选）
    pub replies: Option<HashMap<String, serde_json::Value>>,

    /// Kafka 主题（可选）
    pub kafka_topic: Option<String>,
}

/// 帧字段定义
#[derive(Debug, Clone, Serialize, Deserialize, Validate, Eq, PartialEq)]
pub struct FrameField {
    /// 字段长度（字节数）
    #[validate(range(min = 1, max = 1024))]
    pub len: u16,

    /// 字段类型
    #[serde(rename = "type")]
    pub field_type: FieldType,

    /// 字段标题/描述
    #[validate(length(min = 1, max = 128))]
    pub title: String,

    /// 字段名称（变量名）
    #[validate(length(max = 64))]
    pub name: Option<String>,

    /// 固定值（用于 fixed 类型）
    pub fixed_value: Option<String>,

    /// 字节序
    pub endian: Option<Endian>,

    /// 是否参与校验和计算
    #[serde(default)]
    pub is_check_sum: bool,

    /// 是否为长度字段
    #[serde(default)]
    pub is_length_sum: bool,

    /// 是否为命令字段
    #[serde(default)]
    pub is_cmd_field: bool,

    /// 是否为消息类型字段
    #[serde(default)]
    pub is_msg_type_field: bool,

    /// 时间格式布局（用于 datetime 类型）
    pub layout: Option<Vec<String>>,

    /// 校验和算法（用于 checksum 类型）
    pub checksum_algo: Option<String>,
}

/// 字段类型
#[derive(Debug, Clone, Serialize, Deserialize, Eq, PartialEq)]
#[serde(rename_all = "lowercase")]
pub enum FieldType {
    /// 固定值
    Fixed,
    /// 无符号整数
    Unsigned,
    /// 有符号整数
    Signed,
    /// 字节数组
    Bytes,
    /// 时间戳
    Datetime,
    /// 校验和
    Checksum,
    /// 字符串
    String,
    /// 浮点数
    Float,
}

/// 字节序
#[derive(Debug, Clone, Serialize, Deserialize, Eq, PartialEq)]
#[serde(rename_all = "lowercase")]
pub enum Endian {
    /// 大端
    Big,
    /// 小端
    Little,
}

/// 校验和配置
#[derive(Debug, Clone, Serialize, Deserialize, Validate, Eq, PartialEq)]
pub struct ChecksumConfig {
    /// 校验算法
    #[validate(length(min = 1, max = 32))]
    pub algo: String,
    /// 校验范围起始位置
    #[validate(range(min = 0))]
    pub from: u16,
    /// 校验字段位置（从末尾计算，负数）
    pub at_end: i16,
    /// 校验范围结束位置（从末尾计算，负数）
    pub to_end: i16,
}

/// 身份标识配置
#[derive(Debug, Clone, Serialize, Deserialize, Validate, Eq, PartialEq)]
pub struct IdentityConfig {
    /// 流水号字段名
    #[validate(length(min = 1, max = 64))]
    pub seq: String,
    /// 设备ID字段名
    #[validate(length(min = 1, max = 64))]
    pub device_id: String,
}

/// 传输层配置
#[derive(Debug, Clone, Serialize, Deserialize, Validate, Eq, PartialEq)]
pub struct TransportConfig {
    /// 传输类型
    #[serde(rename = "type")]
    pub transport_type: TransportType,
    /// 端口号
    #[validate(range(min = 1, max = 65535))]
    pub port: u16,
    /// 分帧配置
    pub framing: FramingConfig,
    /// 空闲超时时间（秒）
    #[validate(range(min = 1, max = 86400))]
    pub idle_timeout_secs: u32,
}

/// 传输类型
#[derive(Debug, Clone, Serialize, Deserialize, Eq, PartialEq)]
#[serde(rename_all = "lowercase")]
pub enum TransportType {
    Tcp,
    Udp,
    Mqtt,
}

/// 分帧配置
#[derive(Debug, Clone, Serialize, Deserialize, Validate, Eq, PartialEq)]
pub struct FramingConfig {
    /// 分帧模式
    pub mode: FramingMode,
    /// 帧起始标识（hex格式，如 "4040"）
    #[validate(length(max = 20))]
    pub start: String,
    /// 帧结束标识（hex格式）
    #[validate(length(max = 20))]
    pub end: String,
    /// 长度字段配置
    pub length_field: Option<LengthFieldConfig>,
    /// 长度调整值
    pub length_adjust: Option<i32>,
    /// 最大帧长度
    #[validate(range(min = 1, max = 65536))]
    pub max_frame_len: u32,
}

/// 分帧模式
#[derive(Debug, Clone, Serialize, Deserialize, Eq, PartialEq)]
#[serde(rename_all = "snake_case")]
pub enum FramingMode {
    StartLength,
    StartEnd,
    LengthOnly,
    FixedLength,
}

/// 长度字段配置
#[derive(Debug, Clone, Serialize, Deserialize, Validate, Eq, PartialEq)]
pub struct LengthFieldConfig {
    /// 偏移量（字节）
    #[validate(range(min = 0))]
    pub offset: u16,
    /// 长度字段大小（字节）
    #[validate(range(min = 1, max = 4))]
    pub size: u8,
    /// 字节序
    pub endian: Endian,
}

impl Default for ProtocolDefinition {
    fn default() -> Self {
        Self {
            frame: vec![
                FrameField {
                    len: 2,
                    field_type: FieldType::Fixed,
                    title: "帧头".to_string(),
                    name: None,
                    fixed_value: Some("@@".to_string()),
                    endian: None,
                    is_check_sum: false,
                    is_length_sum: false,
                    is_cmd_field: false,
                    is_msg_type_field: false,
                    layout: None,
                    checksum_algo: None,
                },
                FrameField {
                    len: 2,
                    field_type: FieldType::Fixed,
                    title: "帧尾".to_string(),
                    name: None,
                    fixed_value: Some("##".to_string()),
                    endian: None,
                    is_check_sum: false,
                    is_length_sum: false,
                    is_cmd_field: false,
                    is_msg_type_field: false,
                    layout: None,
                    checksum_algo: None,
                },
            ],
            checksum: None,
            identity: None,
            transport: TransportConfig {
                transport_type: TransportType::Tcp,
                port: 9001,
                framing: FramingConfig {
                    mode: FramingMode::StartEnd,
                    start: "4040".to_string(),
                    end: "2323".to_string(),
                    length_field: None,
                    length_adjust: None,
                    max_frame_len: 1024,
                },
                idle_timeout_secs: 300,
            },
            rules: None,
            replies: None,
            kafka_topic: None,
        }
    }
}
