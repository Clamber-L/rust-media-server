use axum::{
    async_trait,
    extract::{FromRequest, Request},
    Json,
};
use serde::de::DeserializeOwned;
use validator::Validate;

use crate::error::WebError;

/// 自动校验的 JSON Extractor
///
/// # Example
/// ```rust
/// use iot_web::{Validated, WebResult, ApiResponse};
/// use axum::Json;
/// use validator::Validate;
/// use serde::Deserialize;
///
/// #[derive(Debug, Deserialize, Validate)]
/// struct CreateUserRequest {
///     #[validate(length(min = 1, max = 50))]
///     name: String,
/// }
///
/// async fn create_user(
///     Validated(Json(req)): Validated<Json<CreateUserRequest>>
/// ) -> WebResult<Json<ApiResponse<String>>> {
///     // req 已经通过校验
///     Ok(ApiResponse::success("ok".to_string()))
/// }
/// ```
pub struct Validated<T>(pub T);

#[async_trait]
impl<S, T> FromRequest<S> for Validated<Json<T>>
where
    T: DeserializeOwned + Validate,
    S: Send + Sync,
{
    type Rejection = WebError;

    async fn from_request(req: Request, state: &S) -> Result<Self, Self::Rejection> {
        // 先解析 JSON
        let Json(value) = Json::<T>::from_request(req, state)
            .await
            .map_err(|e| WebError::BadRequest(format!("JSON 解析失败: {}", e)))?;

        // 校验参数
        value.validate().map_err(WebError::from)?;

        Ok(Validated(Json(value)))
    }
}
