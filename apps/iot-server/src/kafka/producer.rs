//! Kafka 生产者

use anyhow::Result;
// use rdkafka::config::ClientConfig;
// use rdkafka::producer::{FutureProducer, FutureRecord};
// use std::time::Duration;

pub struct KafkaProducer {
    // producer: FutureProducer,
}

impl KafkaProducer {
    pub fn new(_brokers: &str) -> Result<Self> {
        // let producer: FutureProducer = ClientConfig::new()
        //     .set("bootstrap.servers", brokers)
        //     .set("message.timeout.ms", "5000")
        //     .create()?;

        Ok(Self {
            // producer
        })
    }

    /// 发送消息
    pub async fn send(&self, _topic: &str, _key: &str, _payload: &str) -> Result<()> {
        // let record = FutureRecord::to(topic)
        //     .key(key)
        //     .payload(payload);

        // self.producer
        //     .send(record, Duration::from_secs(5))
        //     .await
        //     .map_err(|(e, _)| anyhow::anyhow!("Kafka send failed: {}", e))?;

        // TODO: Windows 环境下 rdkafka 编译问题，暂时注释
        tracing::warn!("Kafka producer not implemented yet");
        Ok(())
    }
}
