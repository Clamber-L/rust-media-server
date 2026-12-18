//! 静态配置（TOML + 环境变量）

use serde::{Deserialize, Serialize};
use anyhow::Result;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AppConfig {
    /// 实例 ID
    pub instance_id: String,

    /// HTTP 绑定地址
    pub http_bind: String,

    /// 实例对外地址（供其他实例转发，如 K8s Pod IP）
    pub advertise_addr: String,

    /// 外部 API Token
    pub api_token: String,

    /// 实例间通信 Token
    pub internal_token: String,

    /// MySQL 配置
    pub mysql: MysqlConfig,

    /// Kafka 配置
    pub kafka: KafkaConfig,

    /// Redis 配置
    pub redis: RedisConfig,

    /// MQTT 配置
    pub mqtt: MqttConfig,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MysqlConfig {
    pub url: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct KafkaConfig {
    pub brokers: String,
    #[serde(default = "default_error_topic")]
    pub error_topic: String,
    #[serde(default = "default_event_topic")]
    pub event_topic: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RedisConfig {
    pub url: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MqttConfig {
    pub host: String,
    pub port: u16,
    pub username: String,
    pub password: String,
    #[serde(default = "default_client_id_prefix")]
    pub client_id_prefix: String,
    #[serde(default = "default_share_group")]
    pub share_group: String,
}

fn default_error_topic() -> String {
    "iot.error".to_string()
}

fn default_event_topic() -> String {
    "iot.event".to_string()
}

fn default_client_id_prefix() -> String {
    "iot-server".to_string()
}

fn default_share_group() -> String {
    "iot-server".to_string()
}

impl AppConfig {
    /// 从 TOML 文件加载配置，支持环境变量覆盖（IOT__ 前缀）
    pub fn load(path: &str) -> Result<Self> {
        let settings = config::Config::builder()
            .add_source(config::File::with_name(path))
            .add_source(
                config::Environment::with_prefix("IOT")
                    .separator("__")
                    .try_parsing(true),
            )
            .build()?;

        let config = settings.try_deserialize()?;
        Ok(config)
    }
}
