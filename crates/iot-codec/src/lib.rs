//! # iot-codec
//!
//! 配置驱动的协议编解码库，核心功能：
//! - 协议定义的数据结构和校验
//! - 通用分帧器（起止符、长度字段、转义）
//! - 通用解码器（字段树解释器）
//! - 通用编码器（模板驱动）
//! - 校验和计算
//!
//! 完全无 IO，纯数据转换。

pub mod definition;
pub mod framing;
pub mod decoder;
pub mod encoder;
pub mod checksum;
pub mod error;

pub use definition::{ProtocolDefinition, FieldDefinition, TransportConfig};
pub use framing::ProtocolFramer;
pub use decoder::Decoder;
pub use encoder::Encoder;
pub use error::{CodecError, CodecResult};
