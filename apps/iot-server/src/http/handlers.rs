//! HTTP 处理器

use axum::{Json, http::StatusCode};
use serde::{Deserialize, Serialize};
use serde_json::Value;

// ========== 下行接口 ==========

#[derive(Debug, Deserialize)]
pub struct SendRequest {
    pub protocol: String,
    pub device_id: String,
    pub reply: String,
    pub body: Value,
}

#[derive(Debug, Serialize)]
#[serde(tag = "status", rename_all = "lowercase")]
pub enum SendResponse {
    Sent {
        instance_id: String,
        seq: u16,
        bytes: String,
    },
    Offline,
}

pub async fn send(
    Json(req): Json<SendRequest>,
) -> Result<Json<SendResponse>, (StatusCode, String)> {
    // TODO:
    // 1. 查 Redis 路由
    // 2. 本机 -> 编码并发送
    // 3. 他机 -> HTTP 转发
    // 4. MQTT -> 直接 publish

    Err((StatusCode::NOT_IMPLEMENTED, "Not implemented".to_string()))
}

// ========== 内部转发接口 ==========

pub async fn internal_send(
    Json(req): Json<SendRequest>,
) -> Result<Json<SendResponse>, (StatusCode, String)> {
    // TODO: 检查内部 token，只在本地发送

    Err((StatusCode::NOT_IMPLEMENTED, "Not implemented".to_string()))
}

// ========== 调试接口 ==========

#[derive(Debug, Deserialize)]
pub struct ValidateRequest {
    pub definition: Value,
}

#[derive(Debug, Serialize)]
pub struct ValidateResponse {
    pub valid: bool,
    pub errors: Vec<String>,
}

pub async fn debug_validate(
    Json(req): Json<ValidateRequest>,
) -> Json<ValidateResponse> {
    // TODO: 解析并校验协议定义

    Json(ValidateResponse {
        valid: false,
        errors: vec!["Not implemented".to_string()],
    })
}

#[derive(Debug, Deserialize)]
#[serde(untagged)]
pub enum DecodeRequest {
    Definition { definition: Value, hex: String },
    Protocol { protocol: String, hex: String },
}

pub async fn debug_decode(
    Json(req): Json<DecodeRequest>,
) -> Result<Json<Value>, (StatusCode, String)> {
    // TODO: 解码并返回结果 + 字段明细

    Err((StatusCode::NOT_IMPLEMENTED, "Not implemented".to_string()))
}

#[derive(Debug, Deserialize)]
#[serde(untagged)]
pub enum EncodeRequest {
    Definition {
        definition: Value,
        reply: String,
        #[serde(skip_serializing_if = "Option::is_none")]
        req_hex: Option<String>,
        #[serde(skip_serializing_if = "Option::is_none")]
        body: Option<Value>,
    },
    Protocol {
        protocol: String,
        reply: String,
        #[serde(skip_serializing_if = "Option::is_none")]
        req_hex: Option<String>,
        #[serde(skip_serializing_if = "Option::is_none")]
        body: Option<Value>,
    },
}

pub async fn debug_encode(
    Json(req): Json<EncodeRequest>,
) -> Result<Json<Value>, (StatusCode, String)> {
    // TODO: 编码并返回 hex

    Err((StatusCode::NOT_IMPLEMENTED, "Not implemented".to_string()))
}

pub async fn get_schema() -> Json<Value> {
    // TODO: 返回协议定义的 JSON Schema

    Json(serde_json::json!({}))
}
