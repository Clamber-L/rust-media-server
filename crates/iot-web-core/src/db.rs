use crate::ClamberError;
use sea_orm::{Database, DatabaseConnection};

pub type DbPool = DatabaseConnection;

/// 创建数据库连接
pub async fn create_pool(database_url: &str) -> Result<DbPool, ClamberError> {
    let db = Database::connect(database_url).await?;
    Ok(db)
}