//! 通用编码器（模板驱动）

use bytes::BytesMut;
use serde_json::Value;
use std::collections::HashMap;
use crate::definition::{FieldDefinition, ReplyTemplate};
use crate::error::{CodecError, CodecResult};

/// 编码上下文
pub struct EncodeContext {
    /// 请求帧（$req）
    pub req: Option<Value>,
    /// 连接最近帧（$conn）
    pub conn: Option<Value>,
    /// 下游提交的参数（$body）
    pub body: Option<Value>,
    /// 自动计数器
    pub auto_seq: u16,
}

/// 编码器
pub struct Encoder {
    fields: Vec<FieldDefinition>,
}

impl Encoder {
    pub fn new(fields: Vec<FieldDefinition>) -> Self {
        Self { fields }
    }

    /// 编码为字节流
    pub fn encode(&self, values: &HashMap<String, Value>, ctx: &EncodeContext) -> CodecResult<Vec<u8>> {
        let mut buf = BytesMut::new();

        // TODO: 递归编码字段树

        Ok(buf.to_vec())
    }
}
