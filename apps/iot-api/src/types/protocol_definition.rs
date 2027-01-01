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
            rules: None,
            replies: None,
            kafka_topic: None,
        }
    }
}
