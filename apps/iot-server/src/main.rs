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
use tracing::{info, error};

#[tokio::main]
async fn main() -> Result<()> {
    // 初始化日志
    tracing_subscriber::fmt()
        .with_env_filter(
            tracing_subscriber::EnvFilter::try_from_default_env()
                .unwrap_or_else(|_| "iot_server=debug,tower_http=debug".into()),
        )
        .json()
        .init();

    info!("Starting iot-server...");

    // TODO: 加载配置
    // TODO: 连接 MySQL 加载协议定义
    // TODO: 连接 Redis、Kafka、EMQX
    // TODO: 启动 HTTP 服务
    // TODO: 启动 TCP 监听器
    // TODO: 启动 MQTT 客户端
    // TODO: 优雅退出

    info!("iot-server started successfully");

    // 保持运行
    tokio::signal::ctrl_c().await?;
    info!("Shutting down...");

    Ok(())
}

