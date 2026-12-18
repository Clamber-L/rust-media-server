//! 本地连接注册表

use std::collections::HashMap;
use std::sync::{Arc, RwLock};

/// 连接信息
#[derive(Debug, Clone)]
pub struct ConnectionInfo {
    pub conn_id: String,
    pub protocol: String,
    pub device_id: Option<String>,
    // TODO: 添加发送通道（用于下行）
}

/// 本地连接注册表
#[derive(Clone)]
pub struct ConnectionRegistry {
    connections: Arc<RwLock<HashMap<String, ConnectionInfo>>>,
}

impl ConnectionRegistry {
    pub fn new() -> Self {
        Self {
            connections: Arc::new(RwLock::new(HashMap::new())),
        }
    }

    /// 注册连接
    pub fn register(&self, conn_id: String, protocol: String) {
        let mut conns = self.connections.write().unwrap();
        conns.insert(
            conn_id.clone(),
            ConnectionInfo {
                conn_id,
                protocol,
                device_id: None,
            },
        );
    }

    /// 绑定设备 ID
    pub fn bind_device(&self, conn_id: &str, device_id: String) {
        let mut conns = self.connections.write().unwrap();
        if let Some(info) = conns.get_mut(conn_id) {
            info.device_id = Some(device_id);
        }
    }

    /// 解除注册
    pub fn unregister(&self, conn_id: &str) {
        let mut conns = self.connections.write().unwrap();
        conns.remove(conn_id);
    }

    /// 获取连接
    pub fn get(&self, conn_id: &str) -> Option<ConnectionInfo> {
        let conns = self.connections.read().unwrap();
        conns.get(conn_id).cloned()
    }
}
