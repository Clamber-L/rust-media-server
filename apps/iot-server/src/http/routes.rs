//! HTTP 路由定义

use axum::{
    Router,
    routing::{get, post},
};

pub fn create_router() -> Router {
    Router::new()
        // 健康检查
        .route("/health", get(health_check))

        // 下行接口（对下游服务）
        .route("/api/v1/send", post(super::handlers::send))

        // 调试接口（供 Web 配置项目）
        .route("/api/v1/debug/validate", post(super::handlers::debug_validate))
        .route("/api/v1/debug/decode", post(super::handlers::debug_decode))
        .route("/api/v1/debug/encode", post(super::handlers::debug_encode))
        .route("/api/v1/schema", get(super::handlers::get_schema))

        // 实例间内部接口
        .route("/internal/v1/send", post(super::handlers::internal_send))

        // Prometheus 指标
        .route("/metrics", get(metrics))
}

async fn health_check() -> &'static str {
    "OK"
}

async fn metrics() -> &'static str {
    // TODO: 导出 Prometheus 指标
    ""
}
