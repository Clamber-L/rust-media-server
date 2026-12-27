mod config;
mod db;
mod entities;
mod handlers;
mod models;
mod routes;
mod types;

use anyhow::Result;
use axum::{middleware, Router};
use std::net::SocketAddr;
use tower_http::cors::{Any, CorsLayer};
use iot_web_core::{logger_subscribe, request_logger};

#[tokio::main]
async fn main() -> Result<()> {
    // 初始化日志模块
    // 注意: guards 必须在整个程序生命周期内保持活跃
    // 如果 guards 被 drop,非阻塞日志写入线程会关闭,后续日志将丢失
    let _guards = logger_subscribe("iot-api");

    // 加载配置
    let config = config::Config::load()?;
    tracing::info!("Loaded configuration: {:?}", config);

    // 初始化数据库连接池
    let pool = db::create_pool(&config.database.url).await?;
    tracing::info!("Database connection pool created");

    // 运行数据库迁移
    db::run_migrations(&pool).await?;
    tracing::info!("Database migrations completed");

    // 配置 CORS
    let cors = CorsLayer::new()
        .allow_origin(Any)
        .allow_methods(Any)
        .allow_headers(Any);

    // 构建路由
    let app = Router::new()
        .nest("/api/v1", routes::api_routes())
        .layer(cors)
        .layer(middleware::from_fn(request_logger))  // 添加请求日志中间件
        .with_state(pool);

    // 启动服务器
    let addr: SocketAddr = config.server.bind.parse()?;
    tracing::info!("Starting server on {}", addr);

    let listener = tokio::net::TcpListener::bind(addr).await?;
    axum::serve(listener, app).await?;

    Ok(())
}
