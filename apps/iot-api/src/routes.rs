use crate::handlers;
use axum::{
    routing::{delete, get, post, put},
    Router,
};

use crate::db::DbPool;

pub fn api_routes() -> Router<DbPool> {
    Router::new()
        // 健康检查
        .route("/health", get(handlers::health_check))
        // 协议管理
        .route("/protocols", get(handlers::list_protocols))
        .route("/protocols", post(handlers::create_protocol))
        .route("/protocols/{id}", get(handlers::get_protocol))
        .route("/protocols/{id}", put(handlers::update_protocol))
        .route("/protocols/{id}", delete(handlers::delete_protocol))
        .route(
            "/protocols/code/{code}",
            get(handlers::get_protocol_by_code),
        )
        // 供 iot-server 调用的接口
        .route("/protocols/enabled", get(handlers::list_enabled_protocols))
}
