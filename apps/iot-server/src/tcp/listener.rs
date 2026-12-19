//! TCP 监听器

use anyhow::Result;
use tokio::net::TcpListener as TokioTcpListener;
use std::sync::Arc;
use crate::protocol::registry::CompiledProtocol;

pub struct TcpListener {
    protocol: Arc<CompiledProtocol>,
    port: u16,
}

impl TcpListener {
    pub fn new(protocol: Arc<CompiledProtocol>, port: u16) -> Self {
        Self { protocol, port }
    }

    /// 启动监听
    pub async fn run(self) -> Result<()> {
        let addr = format!("0.0.0.0:{}", self.port);
        let listener = TokioTcpListener::bind(&addr).await?;

        tracing::info!(
            protocol = %self.protocol.code,
            port = self.port,
            "TCP listener started"
        );

        loop {
            match listener.accept().await {
                Ok((stream, peer_addr)) => {
                    tracing::debug!(
                        protocol = %self.protocol.code,
                        peer = %peer_addr,
                        "New connection"
                    );

                    // TODO: 为每个连接启动一个 task
                    // let conn = Connection::new(stream, self.protocol.clone());
                    // tokio::spawn(conn.run());
                }
                Err(e) => {
                    tracing::error!(error = %e, "Accept failed");
                }
            }
        }
    }
}
