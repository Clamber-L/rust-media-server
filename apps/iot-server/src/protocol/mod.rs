//! 协议管理模块
//!
//! 负责从 MySQL 加载协议定义，编译并缓存

pub mod loader;
pub mod registry;

pub use loader::ProtocolLoader;
pub use registry::ProtocolRegistry;
