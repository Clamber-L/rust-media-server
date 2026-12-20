use axum::{
    extract::{FromRequest, Query, Request},
    Json,
};
use serde::de::DeserializeOwned;
use std::future::Future;
use std::pin::Pin;
use validator::Validate;

use crate::error::WebError;

/// 自动校验的 Extractor
///
/// # Example - JSON
/// ```rust
/// use iot_web_core::{Validated, WebResult, ApiResponse};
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
///
/// # Example - Query
/// ```rust
/// use iot_web_core::{Validated, WebResult, ApiResponse};
/// use axum::extract::Query;
/// use validator::Validate;
/// use serde::Deserialize;
///
/// #[derive(Debug, Deserialize, Validate)]
/// struct SearchQuery {
///     #[validate(range(min = 1))]
///     page: Option<i64>,
/// }
///
/// async fn search(
///     Validated(Query(query)): Validated<Query<SearchQuery>>
/// ) -> WebResult<Json<ApiResponse<String>>> {
///     // query 已经通过校验
///     Ok(ApiResponse::success("ok".to_string()))
/// }
/// ```
pub struct Validated<T>(pub T);

// JSON 校验
impl<S, T> FromRequest<S> for Validated<Json<T>>
where
    T: DeserializeOwned + Validate,
    S: Send + Sync,
{
    type Rejection = WebError;

    fn from_request(
        req: Request,
        state: &S,
    ) -> impl Future<Output = Result<Self, Self::Rejection>> + Send {
        let state = state.clone();
        async move {
            // 先解析 JSON
            let Json(value) = Json::<T>::from_request(req, &state)
                .await
                .map_err(|e| WebError::BadRequest(format!("JSON 解析失败: {}", e)))?;

            // 校验参数
            value.validate().map_err(WebError::from)?;

            Ok(Validated(Json(value)))
        }
    }
}

// Query 校验
impl<S, T> FromRequest<S> for Validated<Query<T>>
where
    T: DeserializeOwned + Validate + Send,
    S: Send + Sync,
{
    type Rejection = WebError;

    fn from_request(
        req: Request,
        state: &S,
    ) -> impl Future<Output = Result<Self, Self::Rejection>> + Send {
        let state = state.clone();
        async move {
            // 先解析 Query
            let Query(value) = Query::<T>::from_request(req, &state)
                .await
                .map_err(|e| WebError::BadRequest(format!("Query 参数解析失败: {}", e)))?;

            // 校验参数
            value.validate().map_err(WebError::from)?;

            Ok(Validated(Query(value)))
        }
    }
}
