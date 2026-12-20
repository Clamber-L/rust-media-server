use crate::{
    db::DbPool,
    error::{ApiError, ApiResponse, ApiResult},
    models::{CreateProtocolRequest, Protocol, ProtocolQuery, ProtocolPagedResponse, UpdateProtocolRequest},
};
use axum::{
    extract::{Path, Query, State},
    http::StatusCode,
    Json,
};
use iot_web_core::PagedResponse;
use sqlx::Row;
use validator::Validate;

/// 获取协议列表（分页）
pub async fn list_protocols(
    State(pool): State<DbPool>,
    Query(query): Query<ProtocolQuery>,
) -> ApiResult<Json<ApiResponse<ProtocolPagedResponse>>> {
    // 手动校验
    query.validate().map_err(ApiError::from)?;
    let page = query.page.unwrap_or(1).max(1);
    let page_size = query.page_size.unwrap_or(20).min(100);
    let offset = (page - 1) * page_size;

    // 构建查询条件
    let mut where_clauses = Vec::new();
    let mut params = Vec::new();

    if let Some(enabled) = query.enabled {
        where_clauses.push("enabled = ?");
        params.push(enabled.to_string());
    }

    if let Some(transport) = &query.transport {
        where_clauses.push("transport = ?");
        params.push(transport.clone());
    }

    let where_sql = if where_clauses.is_empty() {
        String::new()
    } else {
        format!("WHERE {}", where_clauses.join(" AND "))
    };

    // 查询总数
    let count_sql = format!("SELECT COUNT(*) as count FROM iot_protocol {}", where_sql);
    let mut count_query = sqlx::query(&count_sql);
    for param in &params {
        count_query = count_query.bind(param);
    }
    let total: i64 = count_query.fetch_one(&pool).await?.get("count");

    // 查询数据
    let data_sql = format!(
        "SELECT * FROM iot_protocol {} ORDER BY id DESC LIMIT ? OFFSET ?",
        where_sql
    );
    let mut data_query = sqlx::query_as::<_, Protocol>(&data_sql);
    for param in &params {
        data_query = data_query.bind(param);
    }
    data_query = data_query.bind(page_size).bind(offset);
    let data = data_query.fetch_all(&pool).await?;

    Ok(ApiResponse::success(PagedResponse::new(
        data,
        total,
        page,
        page_size,
    )))
}

/// 获取所有启用的协议（供 iot-server 调用）
pub async fn list_enabled_protocols(
    State(pool): State<DbPool>,
) -> ApiResult<Json<ApiResponse<Vec<Protocol>>>> {
    let protocols = sqlx::query_as::<_, Protocol>(
        "SELECT * FROM iot_protocol WHERE enabled = 1 ORDER BY id",
    )
    .fetch_all(&pool)
    .await?;

    Ok(ApiResponse::success(protocols))
}

/// 根据 ID 获取协议
pub async fn get_protocol(
    State(pool): State<DbPool>,
    Path(id): Path<i64>,
) -> ApiResult<Json<ApiResponse<Protocol>>> {
    let protocol = sqlx::query_as::<_, Protocol>("SELECT * FROM iot_protocol WHERE id = ?")
        .bind(id)
        .fetch_optional(&pool)
        .await?
        .ok_or_else(|| ApiError::NotFound(format!("协议 ID {} 不存在", id)))?;

    Ok(ApiResponse::success(protocol))
}

/// 根据 code 获取协议
pub async fn get_protocol_by_code(
    State(pool): State<DbPool>,
    Path(code): Path<String>,
) -> ApiResult<Json<ApiResponse<Protocol>>> {
    let protocol = sqlx::query_as::<_, Protocol>("SELECT * FROM iot_protocol WHERE code = ?")
        .bind(&code)
        .fetch_optional(&pool)
        .await?
        .ok_or_else(|| ApiError::NotFound(format!("协议 {} 不存在", code)))?;

    Ok(ApiResponse::success(protocol))
}

/// 创建协议
pub async fn create_protocol(
    State(pool): State<DbPool>,
    Json(req): Json<CreateProtocolRequest>,
) -> ApiResult<Json<ApiResponse<Protocol>>> {
    // 参数校验
    req.validate().map_err(ApiError::from)?;
    // 检查 code 是否已存在
    let existing = sqlx::query("SELECT id FROM iot_protocol WHERE code = ?")
        .bind(&req.code)
        .fetch_optional(&pool)
        .await?;

    if existing.is_some() {
        return Err(ApiError::Conflict(format!(
            "协议编码 {} 已存在",
            req.code
        )));
    }

    let enabled = req.enabled.unwrap_or(true);

    let result = sqlx::query(
        "INSERT INTO iot_protocol (code, name, transport, enabled, definition) VALUES (?, ?, ?, ?, ?)",
    )
    .bind(&req.code)
    .bind(&req.name)
    .bind(&req.transport)
    .bind(enabled)
    .bind(&req.definition)
    .execute(&pool)
    .await?;

    let id = result.last_insert_id() as i64;

    // 返回创建的协议
    get_protocol(State(pool), Path(id)).await
}

/// 更新协议
pub async fn update_protocol(
    State(pool): State<DbPool>,
    Path(id): Path<i64>,
    Json(req): Json<UpdateProtocolRequest>,
) -> ApiResult<Json<ApiResponse<Protocol>>> {
    // 参数校验
    req.validate().map_err(ApiError::from)?;
    // 检查协议是否存在
    let _ = get_protocol(State(pool.clone()), Path(id)).await?;

    // 构建更新语句
    let mut updates = Vec::new();

    if req.name.is_some() {
        updates.push("name = ?");
    }

    if req.transport.is_some() {
        updates.push("transport = ?");
    }

    if req.enabled.is_some() {
        updates.push("enabled = ?");
    }

    if req.definition.is_some() {
        updates.push("definition = ?");
    }

    if updates.is_empty() {
        return get_protocol(State(pool), Path(id)).await;
    }

    let sql = format!(
        "UPDATE iot_protocol SET {} WHERE id = ?",
        updates.join(", ")
    );

    let mut query = sqlx::query(&sql);

    if let Some(name) = req.name {
        query = query.bind(name);
    }
    if let Some(transport) = req.transport {
        query = query.bind(transport);
    }
    if let Some(enabled) = req.enabled {
        query = query.bind(enabled);
    }
    if let Some(definition) = req.definition {
        query = query.bind(definition);
    }

    query = query.bind(id);
    query.execute(&pool).await?;

    // 返回更新后的协议
    get_protocol(State(pool), Path(id)).await
}

/// 删除协议
pub async fn delete_protocol(
    State(pool): State<DbPool>,
    Path(id): Path<i64>,
) -> ApiResult<StatusCode> {
    let result = sqlx::query("DELETE FROM iot_protocol WHERE id = ?")
        .bind(id)
        .execute(&pool)
        .await?;

    if result.rows_affected() == 0 {
        return Err(ApiError::NotFound(format!("协议 ID {} 不存在", id)));
    }

    Ok(StatusCode::NO_CONTENT)
}

/// 健康检查
pub async fn health_check() -> &'static str {
    "OK"
}
