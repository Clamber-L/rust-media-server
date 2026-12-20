//! TCP 连接处理

use tokio::net::TcpStream;
use std::sync::Arc;
use crate::protocol::registry::CompiledProtocol;

pub struct Connection {
    stream: TcpStream,
    protocol: Arc<CompiledProtocol>,
    conn_id: String,
}

impl Connection {
    pub fn new(stream: TcpStream, protocol: Arc<CompiledProtocol>) -> Self {
        let conn_id = ulid::Ulid::generate().to_string();
        Self {
            stream,
            protocol,
            conn_id,
        }
    }

    /// 运行连接处理循环
    pub async fn run(self) {
        tracing::debug!(
            conn_id = %self.conn_id,
            protocol = %self.protocol.code,
            "Connection task started"
        );

        // TODO:
        // 1. 使用 Framed<TcpStream, ProtocolFramer> 分帧
        // 2. 校验每帧
        // 3. 解码
        // 4. 提取 device_id/seq
        // 5. 绑定连接到 Redis
        // 6. 去重
        // 7. 按规则自动确认
        // 8. 发送到 Kafka
    }
}
