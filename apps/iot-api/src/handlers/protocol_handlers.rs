use crate::{
    db::DbPool,
    entities::{prelude::*, protocol},
    params::{self, CreateProtocolRequest, ProtocolQuery, ProtocolPagedResponse, UpdateProtocolRequest},
};
use axum::{
    extract::{Path, Query, State},
    http::StatusCode,
    Json,
};
use iot_web_core::{ApiResponse, ClamberError, PagedResponse, Validated};
use sea_orm::{
    ActiveModelTrait, ColumnTrait, Condition, EntityTrait, PaginatorTrait, QueryFilter, QueryOrder, Set,
};
use tracing::info;

type ApiResult<T> = Result<T, ClamberError>;

/// 获取协议列表（分页）
pub async fn list_protocols(
    State(db): State<DbPool>,
    Validated(Query(query)): Validated<Query<ProtocolQuery>>,
) -> ApiResult<Json<ApiResponse<ProtocolPagedResponse>>> {
    let page = query.page.unwrap_or(1).max(1);
    let page_size = query.page_size.unwrap_or(20).min(100);

    // 构建查询条件
    let mut condition = Condition::all();

    if let Some(enabled) = query.enabled {
        condition = condition.add(protocol::Column::Enabled.eq(enabled));
    }

    if let Some(trans_type) = &query.trans_type {
        condition = condition.add(protocol::Column::TransType.eq(trans_type));
    }

    if let Some(keyword) = &query.keyword {
        let keyword_condition = Condition::any()
            .add(protocol::Column::Code.contains(keyword))
            .add(protocol::Column::Name.contains(keyword));
        condition = condition.add(keyword_condition);
    }

    // 查询数据
    let paginator = Protocol::find()
        .filter(condition)
        .order_by_desc(protocol::Column::Id)
        .paginate(&db, page_size as u64);

    let total = paginator.num_items().await? as i64;
    let models = paginator.fetch_page((page - 1) as u64).await?;

    // 转换为响应模型
    let data: Vec<params::Protocol> = models.into_iter().map(Into::into).collect();

    Ok(ApiResponse::success(PagedResponse::new(
        data,
        total,
        page,
        page_size,
    )))
}

/// 获取所有启用的协议（供 iot-server 调用）
pub async fn list_enabled_protocols(
    State(db): State<DbPool>,
) -> ApiResult<Json<ApiResponse<Vec<params::Protocol>>>> {
    let models = Protocol::find()
        .filter(protocol::Column::Enabled.eq(true))
        .order_by_asc(protocol::Column::Id)
        .all(&db)
        .await?;

    let protocols: Vec<params::Protocol> = models.into_iter().map(Into::into).collect();

    Ok(ApiResponse::success(protocols))
}

/// 根据 ID 获取协议
pub async fn get_protocol(
    State(db): State<DbPool>,
    Path(id): Path<i64>,
) -> ApiResult<Json<ApiResponse<params::Protocol>>> {
    let model = Protocol::find_by_id(id)
        .one(&db)
        .await?
        .ok_or_else(|| ClamberError::NotFound(format!("协议 ID {} 不存在", id)))?;

    Ok(ApiResponse::success(model.into()))
}

/// 根据 code 获取协议
pub async fn get_protocol_by_code(
    State(db): State<DbPool>,
    Path(code): Path<String>,
) -> ApiResult<Json<ApiResponse<params::Protocol>>> {
    let model = Protocol::find()
        .filter(protocol::Column::Code.eq(&code))
        .one(&db)
        .await?
        .ok_or_else(|| ClamberError::NotFound(format!("协议 {} 不存在", code)))?;

    Ok(ApiResponse::success(model.into()))
}

/// 创建协议
pub async fn create_protocol(
    State(db): State<DbPool>,
    Validated(Json(req)): Validated<Json<CreateProtocolRequest>>,
) -> ApiResult<Json<ApiResponse<params::Protocol>>> {
    info!("创建协议参数:{:?}", req);
    // 检查 code 是否已存在
    let existing = Protocol::find()
        .filter(protocol::Column::Code.eq(&req.code))
        .one(&db)
        .await?;

    if existing.is_some() {
        return Err(ClamberError::Conflict(format!(
            "协议编码 {} 已存在",
            req.code
        )));
    }

    let enabled = req.enabled.unwrap_or(true);

    // 转换 definition 为 JSON
    let definition_json = serde_json::to_value(&req.definition)
        .map_err(|e| ClamberError::InternalError(format!("序列化定义失败: {}", e)))?;

    // 创建协议
    let new_protocol = protocol::ActiveModel {
        code: Set(req.code),
        name: Set(req.name),
        transport: Set(req.transport),
        trans_type: Set(req.trans_type),
        enabled: Set(enabled),
        definition: Set(definition_json),
        ..Default::default()
    };

    let result = new_protocol.insert(&db).await?;

    Ok(ApiResponse::success(result.into()))
}

/// 更新协议
pub async fn update_protocol(
    State(db): State<DbPool>,
    Path(id): Path<i64>,
    Validated(Json(req)): Validated<Json<UpdateProtocolRequest>>,
) -> ApiResult<Json<ApiResponse<params::Protocol>>> {
    // 检查协议是否存在
    let existing = Protocol::find_by_id(id)
        .one(&db)
        .await?
        .ok_or_else(|| ClamberError::not_found(format!("协议 ID {} 不存在", id)))?;

    // 构建更新模型
    let mut active_model: protocol::ActiveModel = existing.into();

    if let Some(name) = req.name {
        active_model.name = Set(name);
    }

    if let Some(transport) = req.transport {
        active_model.transport = Set(transport);
    }

    if let Some(enabled) = req.enabled {
        active_model.enabled = Set(enabled);
    }

    if let Some(trans_type) = req.trans_type {
        active_model.trans_type = Set(trans_type);
    }

    if let Some(definition) = req.definition {
        let definition_json = serde_json::to_value(&definition)
            .map_err(|e| ClamberError::InternalError(format!("序列化定义失败: {}", e)))?;
        active_model.definition = Set(definition_json);
    }

    let result = active_model.update(&db).await?;

    Ok(ApiResponse::success(result.into()))
}

/// 删除协议
pub async fn delete_protocol(
    State(db): State<DbPool>,
    Path(id): Path<i64>,
) -> ApiResult<StatusCode> {
    let result = Protocol::delete_by_id(id).exec(&db).await?;

    if result.rows_affected == 0 {
        return Err(ClamberError::NotFound(format!("协议 ID {} 不存在", id)));
    }

    Ok(StatusCode::NO_CONTENT)
}

/// 健康检查
pub async fn health_check() -> &'static str {
    "OK"
}
