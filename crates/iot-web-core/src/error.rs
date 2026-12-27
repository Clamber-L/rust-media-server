use axum::{
    http::StatusCode,
    response::{IntoResponse, Response},
    Json,
};
use serde_json::json;
use thiserror::Error;

/// 统一的错误类型
#[derive(Error, Debug)]
pub enum ClamberError {
    // ========== 业务错误 ==========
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

    // ========== 数据库错误 ==========
    #[error("数据库操作错误: {0}")]
    Database(#[from] sea_orm::DbErr),

    #[error("数据库连接错误: {0}")]
    DatabaseConnection(String),

    #[error("数据库配置错误: {0}")]
    DatabaseConfig(String),

    #[error("数据库迁移错误: {0}")]
    DatabaseMigration(String),

    #[error("数据库事务错误: {0}")]
    DatabaseTransaction(String),

    #[error("实体不存在: {entity_name} (id: {id})")]
    EntityNotFound { entity_name: String, id: String },

    #[error("约束冲突: {0}")]
    ConstraintViolation(String),
}

impl ClamberError {
    /// 获取 HTTP 状态码
    pub fn status_code(&self) -> StatusCode {
        match self {
            ClamberError::ValidationError(_) | ClamberError::BadRequest(_) => StatusCode::BAD_REQUEST,
            ClamberError::NotFound(_) | ClamberError::EntityNotFound { .. } => StatusCode::NOT_FOUND,
            ClamberError::Conflict(_) | ClamberError::ConstraintViolation(_) => StatusCode::CONFLICT,
            _ => StatusCode::INTERNAL_SERVER_ERROR,
        }
    }

    /// 获取错误码
    pub fn error_code(&self) -> i32 {
        match self {
            ClamberError::ValidationError(_) | ClamberError::BadRequest(_) => 400,
            ClamberError::NotFound(_) | ClamberError::EntityNotFound { .. } => 404,
            ClamberError::Conflict(_) | ClamberError::ConstraintViolation(_) => 409,
            _ => 500,
        }
    }

    // ========== 便捷构造方法 ==========

    pub fn not_found(msg: impl Into<String>) -> Self {
        ClamberError::NotFound(msg.into())
    }

    pub fn conflict(msg: impl Into<String>) -> Self {
        ClamberError::Conflict(msg.into())
    }

    pub fn bad_request(msg: impl Into<String>) -> Self {
        ClamberError::BadRequest(msg.into())
    }

    pub fn internal_error(msg: impl Into<String>) -> Self {
        ClamberError::InternalError(msg.into())
    }

    pub fn entity_not_found(entity_name: impl Into<String>, id: impl Into<String>) -> Self {
        ClamberError::EntityNotFound {
            entity_name: entity_name.into(),
            id: id.into(),
        }
    }

    pub fn constraint_violation(constraint: impl Into<String>) -> Self {
        ClamberError::ConstraintViolation(constraint.into())
    }

    pub fn db_connection(msg: impl Into<String>) -> Self {
        ClamberError::DatabaseConnection(msg.into())
    }

    pub fn db_config(msg: impl Into<String>) -> Self {
        ClamberError::DatabaseConfig(msg.into())
    }

    pub fn db_migration(msg: impl Into<String>) -> Self {
        ClamberError::DatabaseMigration(msg.into())
    }

    pub fn db_transaction(msg: impl Into<String>) -> Self {
        ClamberError::DatabaseTransaction(msg.into())
    }
}

impl IntoResponse for ClamberError {
    fn into_response(self) -> Response {
        // 记录错误日志
        match &self {
            ClamberError::ValidationError(msg) | ClamberError::BadRequest(msg) => {
                tracing::warn!("Validation/BadRequest: {}", msg);
            }
            ClamberError::NotFound(msg) => {
                tracing::info!("NotFound: {}", msg);
            }
            ClamberError::EntityNotFound { .. } => {
                tracing::info!("EntityNotFound: {}", self);
            }
            ClamberError::Conflict(msg) | ClamberError::ConstraintViolation(msg) => {
                tracing::warn!("Conflict: {}", msg);
            }
            _ => {
                tracing::error!("Error: {:?}", self);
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
impl From<validator::ValidationErrors> for ClamberError {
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

        ClamberError::ValidationError(messages.join("; "))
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
