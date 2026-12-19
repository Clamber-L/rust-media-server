//! MQTT 客户端

use anyhow::Result;
use rumqttc::{AsyncClient, MqttOptions, QoS, Event, Packet};

pub struct MqttClient {
    client: AsyncClient,
}

impl MqttClient {
    pub fn new(host: &str, port: u16, client_id: &str) -> Result<Self> {
        let mut mqtt_options = MqttOptions::new(client_id, host, port);
        mqtt_options.set_keep_alive(std::time::Duration::from_secs(30));

        let (client, mut eventloop) = AsyncClient::new(mqtt_options, 10);

        // TODO: 启动事件循环
        tokio::spawn(async move {
            loop {
                match eventloop.poll().await {
                    Ok(Event::Incoming(Packet::Publish(p))) => {
                        tracing::debug!(topic = %p.topic, "MQTT message received");
                        // TODO: 解析并发送到 Kafka
                    }
                    Ok(_) => {}
                    Err(e) => {
                        tracing::error!(error = %e, "MQTT connection error");
                        break;
                    }
                }
            }
        });

        Ok(Self { client })
    }

    /// 订阅主题（共享订阅）
    pub async fn subscribe(&self, topic: &str, share_group: &str) -> Result<()> {
        let shared_topic = format!("$share/{}/{}", share_group, topic);
        self.client.subscribe(&shared_topic, QoS::AtLeastOnce).await?;
        tracing::info!(topic = %shared_topic, "Subscribed to MQTT topic");
        Ok(())
    }

    /// 发布消息（下行）
    pub async fn publish(&self, topic: &str, payload: Vec<u8>) -> Result<()> {
        self.client.publish(topic, QoS::AtLeastOnce, false, payload).await?;
        Ok(())
    }
}
