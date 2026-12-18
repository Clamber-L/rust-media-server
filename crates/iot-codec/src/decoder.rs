//! 通用解码器（字段树解释器）

use bytes::Buf;
use serde_json::Value;
use std::collections::HashMap;
use crate::definition::FieldDefinition;
use crate::error::{CodecError, CodecResult};

/// 解码上下文
pub struct DecodeContext {
    /// 当前作用域及外层作用域的字段值（用于引用）
    scopes: Vec<HashMap<String, Value>>,
    /// 警告信息
    warnings: Vec<String>,
}

impl DecodeContext {
    pub fn new() -> Self {
        Self {
            scopes: vec![HashMap::new()],
            warnings: Vec::new(),
        }
    }

    /// 进入新作用域
    pub fn push_scope(&mut self) {
        self.scopes.push(HashMap::new());
    }

    /// 离开当前作用域
    pub fn pop_scope(&mut self) {
        self.scopes.pop();
    }

    /// 在当前作用域设置字段
    pub fn set(&mut self, name: String, value: Value) {
        if let Some(scope) = self.scopes.last_mut() {
            scope.insert(name, value);
        }
    }

    /// 查找字段（从当前作用域向外查找）
    pub fn get(&self, path: &str) -> Option<&Value> {
        // TODO: 支持路径查找，如 "header.app_len"
        for scope in self.scopes.iter().rev() {
            if let Some(v) = scope.get(path) {
                return Some(v);
            }
        }
        None
    }

    pub fn add_warning(&mut self, warning: String) {
        self.warnings.push(warning);
    }

    pub fn warnings(&self) -> &[String] {
        &self.warnings
    }
}

/// 解码器
pub struct Decoder {
    fields: Vec<FieldDefinition>,
}

impl Decoder {
    pub fn new(fields: Vec<FieldDefinition>) -> Self {
        Self { fields }
    }

    /// 解码字节流
    pub fn decode(&self, data: &[u8]) -> CodecResult<(Value, Vec<String>)> {
        let mut ctx = DecodeContext::new();
        let mut buf = data;

        // TODO: 递归解析字段树
        let result = Value::Object(serde_json::Map::new());

        Ok((result, ctx.warnings().to_vec()))
    }
}
