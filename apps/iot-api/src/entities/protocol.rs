use chrono::{DateTime, Utc};
use sea_orm::entity::prelude::*;
use serde::{Deserialize, Serialize};

/// 协议实体
#[derive(Clone, Debug, PartialEq, Eq, DeriveEntityModel, Serialize, Deserialize)]
#[sea_orm(table_name = "iot_protocol")]
pub struct Model {
    #[sea_orm(primary_key)]
    pub id: i64,

    #[sea_orm(unique)]
    pub code: String,

    pub name: String,

    /// 传输端口号
    pub transport: i32,

    /// 传输类型（tcp/udp/mqtt）
    pub trans_type: String,

    pub enabled: bool,

    /// 协议定义 - 存储为 JSON
    #[sea_orm(column_type = "Json")]
    pub definition: serde_json::Value,

    pub created_at: DateTime<Utc>,

    pub updated_at: DateTime<Utc>,
}

#[derive(Copy, Clone, Debug, EnumIter, DeriveRelation)]
pub enum Relation {}

impl ActiveModelBehavior for ActiveModel {}
