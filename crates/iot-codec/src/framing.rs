//! 分帧器（Frame Splitter）
//!
//! 负责从 TCP 字节流中切分出完整的协议帧

use bytes::{Buf, BytesMut};
use crate::definition::{FramingConfig, FramingMode};
use crate::error::{CodecError, CodecResult};

/// 协议分帧器
pub struct ProtocolFramer {
    config: FramingConfig,
    buffer: BytesMut,
    garbage_bytes: usize,
}

impl ProtocolFramer {
    pub fn new(config: FramingConfig) -> Self {
        Self {
            config,
            buffer: BytesMut::with_capacity(4096),
            garbage_bytes: 0,
        }
    }

    /// 添加新数据到缓冲区
    pub fn feed(&mut self, data: &[u8]) {
        self.buffer.extend_from_slice(data);
    }

    /// 尝试从缓冲区提取一个完整帧
    /// 返回 None 表示需要更多数据
    pub fn next_frame(&mut self) -> CodecResult<Option<bytes::Bytes>> {
        // TODO: 实现具体的分帧逻辑
        // - start_length: 查找起始符，读长度字段，校验结束符
        // - delimited: 查找起止符，处理转义
        // - fixed: 固定长度切分

        todo!("Implement framing logic")
    }

    /// 获取丢弃的垃圾字节数
    pub fn garbage_bytes(&self) -> usize {
        self.garbage_bytes
    }
}
