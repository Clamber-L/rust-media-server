use crate::entities::protocol;
use crate::types::ProtocolDefinition;
use iot_web_core::PagedResponse;
use serde::{Deserialize, Serialize};
use validator::Validate;

/// 协议响应模型（带类型定义的 definition 字段）
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Protocol {
    pub id: i64,
    pub code: String,
    pub name: String,
    pub transport: String,
    pub enabled: bool,
    pub definition: ProtocolDefinition,
    pub created_at: chrono::DateTime<chrono::Utc>,
    pub updated_at: chrono::DateTime<chrono::Utc>,
}

impl From<protocol::Model> for Protocol {
    fn from(model: protocol::Model) -> Self {
        Self {
            id: model.id,
            code: model.code,
            name: model.name,
            transport: model.transport,
            enabled: model.enabled,
            definition: serde_json::from_value(model.definition).unwrap_or_default(),
            created_at: model.created_at,
            updated_at: model.updated_at,
        }
    }
}

/// 创建协议请求
#[derive(Debug, Deserialize, Serialize, Validate)]
pub struct CreateProtocolRequest {
    #[validate(length(min = 1, max = 64))]
    pub code: String,

    #[validate(length(min = 1, max = 128))]
    pub name: String,

    #[validate(length(min = 2, max = 10))]
    pub transport: String,

    pub enabled: Option<bool>,

    #[validate(nested)]
    pub definition: ProtocolDefinition,
}

/// 更新协议请求
#[derive(Debug, Deserialize, Serialize, Validate)]
pub struct UpdateProtocolRequest {
    #[validate(length(min = 1, max = 128))]
    pub name: Option<String>,

    #[validate(length(min = 2, max = 10))]
    pub transport: Option<String>,

    pub enabled: Option<bool>,

    #[validate(nested)]
    pub definition: Option<ProtocolDefinition>,
}

/// 协议列表查询参数
#[derive(Debug, Deserialize, Validate)]
pub struct ProtocolQuery {
    pub enabled: Option<bool>,
    pub transport: Option<String>,

    #[validate(range(min = 1))]
    pub page: Option<i64>,

    #[validate(range(min = 1, max = 100))]
    pub page_size: Option<i64>,

    #[validate(length(max = 100))]
    pub keyword: Option<String>,
}

// Re-export PagedResponse
pub type ProtocolPagedResponse = PagedResponse<Protocol>;
