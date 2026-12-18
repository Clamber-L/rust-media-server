//! 错误类型定义

use thiserror::Error;

pub type CodecResult<T> = Result<T, CodecError>;

#[derive(Error, Debug)]
pub enum CodecError {
    #[error("定义校验失败: {0}")]
    ValidationError(String),

    #[error("字段 {path} 解析失败: {reason}")]
    DecodeError { path: String, reason: String },

    #[error("字段 {path} 编码失败: {reason}")]
    EncodeError { path: String, reason: String },

    #[error("校验和不匹配: 期望 {expected:#x}, 实际 {actual:#x}")]
    ChecksumMismatch { expected: u32, actual: u32 },

    #[error("分帧失败: {0}")]
    FramingError(String),

    #[error("缓冲区不足: 需要 {needed} 字节, 但只有 {available} 字节")]
    InsufficientData { needed: usize, available: usize },

    #[error("引用字段未找到: {0}")]
    ReferenceNotFound(String),

    #[error("不支持的类型: {0}")]
    UnsupportedType(String),

    #[error("JSON 操作失败: {0}")]
    JsonError(#[from] serde_json::Error),

    #[error("其他错误: {0}")]
    Other(String),
}
