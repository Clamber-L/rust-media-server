use std::fs;
use std::time::Instant;
use axum::{
    extract::Request,
    http::StatusCode,
    middleware::Next,
    response::Response,
};
use tracing::metadata::LevelFilter;
use tracing_appender::non_blocking::WorkerGuard;
use tracing_appender::rolling;
use tracing_subscriber::filter::filter_fn;
use tracing_subscriber::layer::SubscriberExt;
use tracing_subscriber::util::SubscriberInitExt;
use tracing_subscriber::{fmt, Layer};

/// 初始化日志订阅器
///
/// 创建三个日志输出：
/// - INFO 级别日志输出到文件
/// - ERROR 级别日志输出到文件
/// - INFO 及以上级别日志输出到控制台
///
/// # Arguments
///
/// * `service_name` - 服务名称，用于日志文件命名
///
/// # Returns
///
/// 返回两个 WorkerGuard，必须在整个程序生命周期内保持活跃
/// 如果 guards 被 drop，非阻塞日志写入线程会关闭，后续日志将丢失
pub fn logger_subscribe(service_name: &str) -> (WorkerGuard, WorkerGuard) {
    let log_dir = "logs";

    fs::create_dir_all(log_dir).unwrap();

    let info_file = rolling::daily(log_dir, format!("{}-info.log", service_name));
    let error_file = rolling::daily(log_dir, format!("{}-error.log", service_name));

    let (info_writer, info_guard) = tracing_appender::non_blocking(info_file);
    let (error_writer, error_guard) = tracing_appender::non_blocking(error_file);

    let info_layer = fmt::layer()
        .with_writer(info_writer)
        .with_ansi(false)
        .with_level(true)
        .with_filter(filter_fn(|metadata| {
            metadata.level() == &tracing::Level::INFO
        }));

    // error_layer 记录 WARN 和 ERROR 级别
    let error_layer = fmt::layer()
        .with_writer(error_writer)
        .with_ansi(false)
        .with_level(true)
        .with_filter(filter_fn(|metadata| {
            matches!(
                metadata.level(),
                &tracing::Level::WARN | &tracing::Level::ERROR
            )
        }));

    let console_layer = fmt::layer()
        .with_ansi(true)
        .with_level(true)
        .with_target(false) // 是否显示模块路径
        .with_filter(LevelFilter::INFO);

    tracing_subscriber::registry()
        .with(info_layer)
        .with(error_layer)
        .with(console_layer)
        .init();

    (info_guard, error_guard)
}

/// 请求日志中间件
///
/// 记录每个 HTTP 请求的方法、路径、状态码和耗时
/// 类似于 Spring Boot 的请求日志
///
/// # 日志格式
///
/// ```text
/// --> POST /api/v1/protocols          (请求开始)
/// <-- POST /api/v1/protocols 200 15ms (请求完成)
/// ```
///
/// # 日志级别
///
/// - 2xx 状态码: INFO
/// - 4xx 状态码: WARN
/// - 5xx 状态码: ERROR
///
/// # Example
///
/// ```rust
/// use axum::{middleware, Router};
/// use iot_web_core::request_logger;
///
/// let app = Router::new()
///     .layer(middleware::from_fn(request_logger));
/// ```
pub async fn request_logger(req: Request, next: Next) -> Response {
    let method = req.method().clone();
    let uri = req.uri().clone();
    let start = Instant::now();

    // 记录请求开始
    tracing::info!("--> {} {}", method, uri);

    // 处理请求
    let response = next.run(req).await;

    // 计算耗时
    let elapsed = start.elapsed();
    let status = response.status();

    // 根据状态码选择日志级别
    match status {
        StatusCode::OK | StatusCode::CREATED | StatusCode::NO_CONTENT => {
            tracing::info!(
                "<-- {} {} {} {:?}",
                method,
                uri,
                status.as_u16(),
                elapsed
            );
        }
        status if status.is_client_error() => {
            tracing::warn!(
                "<-- {} {} {} {:?}",
                method,
                uri,
                status.as_u16(),
                elapsed
            );
        }
        status if status.is_server_error() => {
            tracing::error!(
                "<-- {} {} {} {:?}",
                method,
                uri,
                status.as_u16(),
                elapsed
            );
        }
        _ => {
            tracing::info!(
                "<-- {} {} {} {:?}",
                method,
                uri,
                status.as_u16(),
                elapsed
            );
        }
    }

    response
}