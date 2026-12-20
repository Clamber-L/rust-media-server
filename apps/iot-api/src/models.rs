use chrono::{DateTime, Utc};
use iot_web_core::PagedResponse;
use serde::{Deserialize, Serialize};
use sqlx::FromRow;
use validator::Validate;

/// 协议数据库模型
#[derive(Debug, Clone, Serialize, Deserialize, FromRow)]
pub struct Protocol {
    pub id: i64,
    pub code: String,
    pub name: String,
    pub transport: String,
    pub enabled: bool,
    pub definition: serde_json::Value,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

/// 创建协议请求
#[derive(Debug, Deserialize, Validate)]
pub struct CreateProtocolRequest {
    #[validate(length(min = 1, max = 64))]
    pub code: String,

    #[validate(length(min = 1, max = 128))]
    pub name: String,

    #[validate(length(min = 2, max = 10))]
    pub transport: String,

    pub enabled: Option<bool>,
    pub definition: serde_json::Value,
}

/// 更新协议请求
#[derive(Debug, Deserialize, Validate)]
pub struct UpdateProtocolRequest {
    #[validate(length(min = 1, max = 128))]
    pub name: Option<String>,

    #[validate(length(min = 2, max = 10))]
    pub transport: Option<String>,

    pub enabled: Option<bool>,
    pub definition: Option<serde_json::Value>,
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
