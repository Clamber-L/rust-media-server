use axum::{
    http::StatusCode,
    response::{IntoResponse, Response},
    Json,
};
use serde_json::json;
use thiserror::Error;

/// Web 错误类型
#[derive(Debug, Error)]
pub enum WebError {
    #[error("参数校验失败: {0}")]
    ValidationError(String),

    #[error("请求的资源不存在: {0}")]
    NotFound(String),

    #[error("请求参数错误: {0}")]
    BadRequest(String),

    #[error("资源已存在: {0}")]
    Conflict(String),

    #[error("内部服务器错误: {0}")]
    InternalError(String),

    #[error("数据库错误")]
    DatabaseError(#[from] sqlx::Error),
}

impl WebError {
    /// 获取 HTTP 状态码
    pub fn status_code(&self) -> StatusCode {
        match self {
            WebError::ValidationError(_) | WebError::BadRequest(_) => StatusCode::BAD_REQUEST,
            WebError::NotFound(_) => StatusCode::NOT_FOUND,
            WebError::Conflict(_) => StatusCode::CONFLICT,
            WebError::InternalError(_) | WebError::DatabaseError(_) => {
                StatusCode::INTERNAL_SERVER_ERROR
            }
        }
    }

    /// 获取错误码
    pub fn error_code(&self) -> i32 {
        match self {
            WebError::ValidationError(_) | WebError::BadRequest(_) => 400,
            WebError::NotFound(_) => 404,
            WebError::Conflict(_) => 409,
            WebError::InternalError(_) | WebError::DatabaseError(_) => 500,
        }
    }
}

impl IntoResponse for WebError {
    fn into_response(self) -> Response {
        // 记录错误日志 - 所有错误都应该被记录
        match &self {
            WebError::ValidationError(msg) => {
                tracing::warn!("Validation error: {}", msg);
            }
            WebError::BadRequest(msg) => {
                tracing::warn!("Bad request: {}", msg);
            }
            WebError::NotFound(msg) => {
                tracing::info!("Not found: {}", msg);
            }
            WebError::Conflict(msg) => {
                tracing::warn!("Conflict: {}", msg);
            }
            WebError::InternalError(msg) => {
                tracing::error!("Internal error: {}", msg);
            }
            WebError::DatabaseError(e) => {
                tracing::error!("Database error: {:?}", e);
            }
        }

        let status = self.status_code();
        let code = self.error_code();
        let message = self.to_string();

        let body = Json(json!({
            "code": code,
            "message": message,
        }));

        (status, body).into_response()
    }
}

/// 实现 validator 错误转换
impl From<validator::ValidationErrors> for WebError {
    fn from(errors: validator::ValidationErrors) -> Self {
        let messages: Vec<String> = errors
            .field_errors()
            .iter()
            .flat_map(|(field, errors)| {
                errors.iter().map(move |error| {
                    format_validation_error(field, error)
                })
            })
            .collect();

        WebError::ValidationError(messages.join("; "))
    }
}

/// 格式化单个校验错误
fn format_validation_error(field: &str, error: &validator::ValidationError) -> String {
    match error.code.as_ref() {
        "length" => {
            if let Some(min) = error.params.get("min") {
                if let Some(max) = error.params.get("max") {
                    format!("{}字段长度必须在{}-{}之间", field, min, max)
                } else {
                    format!("{}字段长度至少为{}", field, min)
                }
            } else if let Some(max) = error.params.get("max") {
                format!("{}字段长度不能超过{}", field, max)
            } else {
                format!("{}字段长度不符合要求", field)
            }
        }
        "range" => {
            if let Some(min) = error.params.get("min") {
                if let Some(max) = error.params.get("max") {
                    format!("{}必须在{}-{}之间", field, min, max)
                } else {
                    format!("{}不能小于{}", field, min)
                }
            } else if let Some(max) = error.params.get("max") {
                format!("{}不能大于{}", field, max)
            } else {
                format!("{}不符合范围要求", field)
            }
        }
        "email" => format!("{}必须是有效的邮箱地址", field),
        "url" => format!("{}必须是有效的URL", field),
        "required" => format!("{}不能为空", field),
        _ => error
            .message
            .as_ref()
            .map(|m| format!("{}: {}", field, m))
            .unwrap_or_else(|| format!("{}校验失败", field)),
    }
}

/// Web Result 类型别名
pub type WebResult<T> = Result<T, WebError>;
