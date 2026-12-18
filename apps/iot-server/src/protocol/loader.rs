//! 协议定义加载器（从 MySQL）

use anyhow::Result;
use sqlx::{MySqlPool, FromRow};
use serde_json::Value;
use iot_codec::ProtocolDefinition;

/// 数据库中的协议记录
#[derive(Debug, FromRow)]
pub struct ProtocolRecord {
    pub id: i64,
    pub code: String,
    pub name: String,
    pub transport: String,
    pub enabled: bool,
    pub definition: Value,
}

pub struct ProtocolLoader {
    pool: MySqlPool,
}

impl ProtocolLoader {
    pub fn new(pool: MySqlPool) -> Self {
        Self { pool }
    }

    /// 加载所有启用的协议
    pub async fn load_enabled(&self) -> Result<Vec<(String, ProtocolDefinition)>> {
        let records = sqlx::query_as::<_, ProtocolRecord>(
            "SELECT id, code, name, transport, enabled, definition FROM iot_protocol WHERE enabled = 1"
        )
        .fetch_all(&self.pool)
        .await?;

        let mut protocols = Vec::new();
        for record in records {
            match serde_json::from_value::<ProtocolDefinition>(record.definition) {
                Ok(def) => {
                    protocols.push((record.code, def));
                }
                Err(e) => {
                    tracing::error!(
                        code = %record.code,
                        error = %e,
                        "Failed to parse protocol definition"
                    );
                }
            }
        }

        Ok(protocols)
    }
}
