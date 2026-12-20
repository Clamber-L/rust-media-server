mod config;
mod db;
mod error;
mod handlers;
mod models;
mod routes;

use anyhow::Result;
use axum::Router;
use std::net::SocketAddr;
use tower_http::cors::{Any, CorsLayer};
use tracing_subscriber::{layer::SubscriberExt, util::SubscriberInitExt};

#[tokio::main]
async fn main() -> Result<()> {
    // 初始化日志
    tracing_subscriber::registry()
        .with(
            tracing_subscriber::EnvFilter::try_from_default_env()
                .unwrap_or_else(|_| "iot_config_api=debug,tower_http=debug".into()),
        )
        .with(tracing_subscriber::fmt::layer())
        .init();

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
        .with_state(pool);

    // 启动服务器
    let addr: SocketAddr = config.server.bind.parse()?;
    tracing::info!("Starting server on {}", addr);

    let listener = tokio::net::TcpListener::bind(addr).await?;
    axum::serve(listener, app).await?;

    Ok(())
}
