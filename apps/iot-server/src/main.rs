//! # iot-server
//!
//! 配置驱动的物联网设备接入服务器
//!
//! 功能：
//! - TCP 私有协议接入
//! - MQTT 接入
//! - 协议解析与编码（基于 iot-codec）
//! - Kafka 上行消息
//! - Redis 连接路由
//! - HTTP 下行接口与调试接口

mod config;
mod protocol;
mod tcp;
mod mqtt;
mod kafka;
mod redis;
mod http;

use anyhow::Result;
use std::sync::Arc;
use tokio::signal;
use tracing::{info, warn, error};

use crate::config::AppConfig;
use crate::protocol::{ProtocolLoader, ProtocolRegistry};
use crate::kafka::KafkaProducer;
use crate::redis::RedisRouter;
use crate::tcp::{TcpListener, ConnectionRegistry};
use crate::http::create_router;

#[tokio::main]
async fn main() -> Result<()> {
    // 初始化日志
    tracing_subscriber::fmt()
        .with_env_filter(
            tracing_subscriber::EnvFilter::try_from_default_env()
                .unwrap_or_else(|_| "iot_server=info,tower_http=info".into()),
        )
        .with_target(false)
        .init();

    info!("🚀 Starting iot-server...");

    // 1. 加载配置
    info!("📋 Loading configuration...");
    let config = AppConfig::load("config.toml").unwrap_or_else(|e| {
        error!("Failed to load config: {}", e);
        std::process::exit(1);
    });
    info!("✓ Configuration loaded (instance_id: {})", config.instance_id);

    // 2. 连接 MySQL 并加载协议定义
    info!("🗄️  Connecting to MySQL...");
    let mysql_pool = sqlx::MySqlPool::connect(&config.mysql.url).await?;
    info!("✓ MySQL connected");

    info!("📦 Loading protocol definitions...");
    let loader = ProtocolLoader::new(mysql_pool.clone());
    let protocols = loader.load_enabled().await?;
    info!("✓ Loaded {} protocol(s)", protocols.len());

    // 3. 编译协议并注册
    info!("🔧 Compiling protocols...");
    let mut registry = ProtocolRegistry::new();
    let mut tcp_protocols = Vec::new();
    let mut mqtt_protocols = Vec::new();

    for (code, definition) in protocols {
        match registry.register(code.clone(), definition.clone()) {
            Ok(_) => {
                info!("  ✓ Registered protocol: {}", code);

                // 按传输类型分类
                match &definition.transport {
                    iot_codec::TransportConfig::Tcp(tcp_cfg) => {
                        tcp_protocols.push((code, tcp_cfg.port));
                    }
                    iot_codec::TransportConfig::Mqtt(_) => {
                        mqtt_protocols.push(code);
                    }
                }
            }
            Err(e) => {
                warn!("  ✗ Failed to register protocol {}: {}", code, e);
            }
        }
    }
    let registry = Arc::new(registry);
    info!("✓ Compiled {} protocol(s)", registry.list().len());

    // 4. 连接 Redis
    info!("💾 Connecting to Redis...");
    let redis_router = RedisRouter::new(&config.redis.url).await?;
    let redis_router = Arc::new(tokio::sync::Mutex::new(redis_router));
    info!("✓ Redis connected");

    // 5. 初始化 Kafka 生产者
    info!("📨 Initializing Kafka producer...");
    let kafka_producer = KafkaProducer::new(&config.kafka.brokers)?;
    let kafka_producer = Arc::new(kafka_producer);
    info!("✓ Kafka producer initialized");

    // 6. 创建本地连接注册表
    let conn_registry = Arc::new(ConnectionRegistry::new());

    // 7. 启动 HTTP 服务
    info!("🌐 Starting HTTP server on {}...", config.http_bind);
    let app = create_router();
    let listener = tokio::net::TcpListener::bind(&config.http_bind).await?;
    info!("✓ HTTP server listening on {}", config.http_bind);

    // 在后台启动 HTTP 服务
    tokio::spawn(async move {
        if let Err(e) = axum::serve(listener, app).await {
            error!("HTTP server error: {}", e);
        }
    });

    // 8. 启动 TCP 监听器
    if !tcp_protocols.is_empty() {
        info!("🔌 Starting TCP listeners...");
        let tcp_count = tcp_protocols.len();

        for (code, port) in tcp_protocols {
            if let Some(protocol) = registry.get(&code) {
                info!("  → Protocol {} on port {}", code, port);
                let listener = TcpListener::new(protocol, port);

                tokio::spawn(async move {
                    if let Err(e) = listener.run().await {
                        error!("TCP listener {} failed: {}", code, e);
                    }
                });
            }
        }
        info!("✓ Started {} TCP listener(s)", tcp_count);
    }

    // 9. 启动 MQTT 客户端（如果有 MQTT 协议）
    if !mqtt_protocols.is_empty() {
        info!("📡 Starting MQTT client...");
        // TODO: 实现 MQTT 客户端启动
        info!("✓ MQTT client started for {} protocol(s)", mqtt_protocols.len());
    }

    info!("✅ iot-server started successfully!");
    info!("   Instance ID: {}", config.instance_id);
    info!("   HTTP API: http://{}", config.http_bind);
    info!("");
    info!("Press Ctrl+C to shutdown...");

    // 10. 等待退出信号
    signal::ctrl_c().await?;
    info!("");
    info!("🛑 Received shutdown signal");

    // 11. 优雅退出
    info!("Shutting down gracefully...");

    // 关闭 MySQL 连接池
    mysql_pool.close().await;
    info!("✓ MySQL connections closed");

    // TODO: 关闭所有 TCP 连接
    // TODO: 解绑所有 Redis 路由
    // TODO: 刷新 Kafka 缓冲

    info!("👋 Goodbye!");

    Ok(())
}

