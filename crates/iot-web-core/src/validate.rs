use axum::{
    extract::{FromRequest, Query, Request},
    Json,
};
use serde::de::DeserializeOwned;
use validator::Validate;
use crate::ClamberError;

pub struct Validated<T>(pub T);

// JSON 校验
impl<S, T> FromRequest<S> for Validated<Json<T>>
where
    T: DeserializeOwned + Validate,
    S: Send + Sync,
{
    type Rejection = ClamberError;

    async fn from_request(req: Request, state: &S) -> Result<Self, Self::Rejection> {
        // 先解析 JSON
        let Json(value) = Json::<T>::from_request(req, state)
            .await
            .map_err(|e| ClamberError::bad_request(format!("JSON 解析失败: {}", e)))?;

        // 校验参数
        value.validate().map_err(ClamberError::from)?;

        Ok(Validated(Json(value)))
    }
}

// Query 校验
impl<S, T> FromRequest<S> for Validated<Query<T>>
where
    T: DeserializeOwned + Validate + Send,
    S: Send + Sync,
{
    type Rejection = ClamberError;

    async fn from_request(req: Request, state: &S) -> Result<Self, Self::Rejection> {
        // 先解析 Query
        let Query(value) = Query::<T>::from_request(req, state)
            .await
            .map_err(|e| ClamberError::bad_request(format!("Query 参数解析失败: {}", e)))?;

        // 校验参数
        value.validate().map_err(ClamberError::from)?;

        Ok(Validated(Query(value)))
    }
}
