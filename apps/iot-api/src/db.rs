use sea_orm::{Database, DatabaseConnection, DbErr};

pub type DbPool = DatabaseConnection;

/// 创建数据库连接
pub async fn create_pool(database_url: &str) -> anyhow::Result<DbPool> {
    let db = Database::connect(database_url).await?;
    Ok(db)
}

/// 运行数据库迁移
pub async fn run_migrations(db: &DbPool) -> anyhow::Result<()> {
    use sea_orm::{ConnectionTrait, Statement};

    let backend = db.get_database_backend();

    db.execute(Statement::from_string(
        backend,
        r#"
        CREATE TABLE IF NOT EXISTS iot_protocol (
            id BIGINT PRIMARY KEY AUTO_INCREMENT,
            code VARCHAR(64) NOT NULL UNIQUE COMMENT '协议唯一编码',
            name VARCHAR(128) NOT NULL COMMENT '协议名称',
            transport VARCHAR(16) NOT NULL COMMENT '传输类型: tcp | mqtt',
            enabled TINYINT(1) NOT NULL DEFAULT 1 COMMENT '是否启用',
            definition JSON NOT NULL COMMENT '协议定义',
            created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            INDEX idx_enabled (enabled),
            INDEX idx_transport (transport),
            INDEX idx_code (code)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='IoT 协议配置表';
        "#.to_string(),
    ))
    .await?;

    Ok(())
}
