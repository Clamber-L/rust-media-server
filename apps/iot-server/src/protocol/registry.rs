//! 协议注册表（运行时缓存）

use std::collections::HashMap;
use std::sync::Arc;
use iot_codec::{ProtocolDefinition, Decoder, Encoder};
use anyhow::Result;

/// 编译后的协议
pub struct CompiledProtocol {
    pub code: String,
    pub definition: ProtocolDefinition,
    pub decoder: Arc<Decoder>,
    pub encoder: Arc<Encoder>,
}

/// 协议注册表
pub struct ProtocolRegistry {
    protocols: HashMap<String, Arc<CompiledProtocol>>,
}

impl ProtocolRegistry {
    pub fn new() -> Self {
        Self {
            protocols: HashMap::new(),
        }
    }

    /// 注册协议
    pub fn register(&mut self, code: String, definition: ProtocolDefinition) -> Result<()> {
        // TODO: 编译定义，创建解码器和编码器
        let decoder = Arc::new(Decoder::new(definition.frame.clone()));
        let encoder = Arc::new(Encoder::new(definition.frame.clone()));

        let compiled = Arc::new(CompiledProtocol {
            code: code.clone(),
            definition,
            decoder,
            encoder,
        });

        self.protocols.insert(code, compiled);
        Ok(())
    }

    /// 获取协议
    pub fn get(&self, code: &str) -> Option<Arc<CompiledProtocol>> {
        self.protocols.get(code).cloned()
    }

    /// 列出所有协议
    pub fn list(&self) -> Vec<String> {
        self.protocols.keys().cloned().collect()
    }
}
