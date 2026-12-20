//! Redis 连接路由

use anyhow::Result;
use redis::AsyncCommands;

#[derive(Debug, Clone)]
pub struct RouteInfo {
    pub instance_id: String,
    pub internal_http_addr: String,
    pub conn_id: String,
}

impl RouteInfo {
    pub fn encode(&self) -> String {
        format!("{}|{}|{}", self.instance_id, self.internal_http_addr, self.conn_id)
    }

    pub fn decode(s: &str) -> Option<Self> {
        let parts: Vec<&str> = s.split('|').collect();
        if parts.len() != 3 {
            return None;
        }
        Some(Self {
            instance_id: parts[0].to_string(),
            internal_http_addr: parts[1].to_string(),
            conn_id: parts[2].to_string(),
        })
    }
}

pub struct RedisRouter {
    conn: redis::aio::MultiplexedConnection,
}

impl RedisRouter {
    pub async fn new(url: &str) -> Result<Self> {
        let client = redis::Client::open(url)?;
        let conn = client.get_multiplexed_async_connection().await?;
        Ok(Self { conn })
    }

    /// 注册连接路由
    pub async fn register(
        &mut self,
        protocol: &str,
        device_id: &str,
        route: &RouteInfo,
        ttl_secs: u64,
    ) -> Result<()> {
        let key = format!("iot:conn:{}:{}", protocol, device_id);
        let value = route.encode();

        self.conn.set_ex::<_, _, ()>(&key, value, ttl_secs).await?;

        Ok(())
    }

    /// 查询连接路由
    pub async fn lookup(&mut self, protocol: &str, device_id: &str) -> Result<Option<RouteInfo>> {
        let key = format!("iot:conn:{}:{}", protocol, device_id);
        let value: Option<String> = self.conn.get(&key).await?;

        Ok(value.and_then(|v| RouteInfo::decode(&v)))
    }

    /// 解除路由（Lua 脚本比较 conn_id）
    pub async fn unregister(
        &mut self,
        protocol: &str,
        device_id: &str,
        conn_id: &str,
    ) -> Result<()> {
        let key = format!("iot:conn:{}:{}", protocol, device_id);

        // Lua 脚本：只有 conn_id 匹配时才删除
        let script = r#"
            local value = redis.call('GET', KEYS[1])
            if value then
                local parts = {}
                for part in string.gmatch(value, "[^|]+") do
                    table.insert(parts, part)
                end
                if parts[3] == ARGV[1] then
                    redis.call('DEL', KEYS[1])
                    return 1
                end
            end
            return 0
        "#;

        redis::Script::new(script)
            .key(&key)
            .arg(conn_id)
            .invoke_async::<_, i32>(&mut self.conn)
            .await?;

        Ok(())
    }
}
