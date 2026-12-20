# 参数校验规范 - Validated Extractor

本文档说明项目中参数校验的统一使用方式。

## 📋 规范原则

**统一使用 `Validated` Extractor 进行参数校验**

- ✅ **推荐**: 使用 `Validated<Json<T>>` 或 `Validated<Query<T>>`
- ❌ **避免**: 手动调用 `req.validate()`

## 🎯 为什么使用 Validated Extractor？

### 优势

1. **代码更简洁**: 校验逻辑由框架自动处理
2. **错误处理统一**: 自动转换为 `WebError`，格式化错误消息
3. **类型安全**: 在类型层面保证参数已校验
4. **符合 Axum 设计哲学**: 利用 Rust 的类型系统

### 对比

```rust
// ❌ 旧方式 - 手动校验
pub async fn create_protocol(
    State(pool): State<DbPool>,
    Json(req): Json<CreateProtocolRequest>,
) -> ApiResult<Json<ApiResponse<Protocol>>> {
    // 需要手动校验
    req.validate().map_err(ApiError::from)?;
    
    // 业务逻辑
    // ...
}

// ✅ 新方式 - Validated Extractor
pub async fn create_protocol(
    State(pool): State<DbPool>,
    Validated(Json(req)): Validated<Json<CreateProtocolRequest>>,
) -> ApiResult<Json<ApiResponse<Protocol>>> {
    // req 已经自动完成校验，直接使用
    // 业务逻辑
    // ...
}
```

## 📝 使用示例

### JSON Body 校验

```rust
use iot_web_core::{Validated, ApiResponse, WebResult};
use axum::Json;
use serde::Deserialize;
use validator::Validate;

#[derive(Debug, Deserialize, Validate)]
pub struct CreateUserRequest {
    #[validate(length(min = 1, max = 50))]
    pub name: String,
    
    #[validate(email)]
    pub email: String,
    
    #[validate(range(min = 18, max = 150))]
    pub age: u8,
}

pub async fn create_user(
    State(pool): State<DbPool>,
    Validated(Json(req)): Validated<Json<CreateUserRequest>>,
) -> WebResult<Json<ApiResponse<User>>> {
    // req 已通过校验，直接使用
    let user = User::create(&pool, req).await?;
    Ok(ApiResponse::success(user))
}
```

### Query 参数校验

```rust
use axum::extract::Query;

#[derive(Debug, Deserialize, Validate)]
pub struct SearchQuery {
    #[validate(length(max = 100))]
    pub keyword: Option<String>,
    
    #[validate(range(min = 1))]
    pub page: Option<i64>,
    
    #[validate(range(min = 1, max = 100))]
    pub page_size: Option<i64>,
}

pub async fn search(
    State(pool): State<DbPool>,
    Validated(Query(query)): Validated<Query<SearchQuery>>,
) -> WebResult<Json<ApiResponse<Vec<Item>>>> {
    // query 已通过校验
    let page = query.page.unwrap_or(1);
    let page_size = query.page_size.unwrap_or(20);
    
    let items = search_items(&pool, &query, page, page_size).await?;
    Ok(ApiResponse::success(items))
}
```

### Path 参数

Path 参数通常不需要复杂校验，直接使用即可：

```rust
use axum::extract::Path;

pub async fn get_user(
    State(pool): State<DbPool>,
    Path(id): Path<i64>,
) -> WebResult<Json<ApiResponse<User>>> {
    let user = User::find_by_id(&pool, id).await?
        .ok_or_else(|| ApiError::NotFound(format!("User {} not found", id)))?;
    Ok(ApiResponse::success(user))
}
```

## 🛠 常用校验规则

### 字符串校验

```rust
#[derive(Validate)]
pub struct StringValidation {
    // 长度限制
    #[validate(length(min = 1, max = 100))]
    pub name: String,
    
    // 长度至少
    #[validate(length(min = 6))]
    pub password: String,
    
    // 长度最多
    #[validate(length(max = 500))]
    pub description: String,
    
    // 邮箱
    #[validate(email)]
    pub email: String,
    
    // URL
    #[validate(url)]
    pub website: String,
    
    // 自定义正则
    #[validate(regex = "PHONE_REGEX")]
    pub phone: String,
}
```

### 数字校验

```rust
#[derive(Validate)]
pub struct NumberValidation {
    // 范围
    #[validate(range(min = 1, max = 100))]
    pub age: u8,
    
    // 最小值
    #[validate(range(min = 0))]
    pub count: i64,
    
    // 最大值
    #[validate(range(max = 999999))]
    pub amount: f64,
}
```

### 嵌套对象校验

```rust
#[derive(Deserialize, Validate)]
pub struct Address {
    #[validate(length(min = 1))]
    pub city: String,
    
    #[validate(length(min = 1))]
    pub street: String,
}

#[derive(Deserialize, Validate)]
pub struct CreateUserRequest {
    #[validate(length(min = 1))]
    pub name: String,
    
    // 嵌套对象也会被校验
    #[validate]
    pub address: Address,
}
```

### 集合校验

```rust
#[derive(Deserialize, Validate)]
pub struct BatchRequest {
    // 集合长度
    #[validate(length(min = 1, max = 100))]
    pub ids: Vec<i64>,
    
    // 校验集合中的每个元素
    #[validate]
    pub items: Vec<Item>,
}
```

### Option 类型校验

```rust
#[derive(Deserialize, Validate)]
pub struct UpdateRequest {
    // Option 字段，如果有值则校验
    #[validate(length(min = 1, max = 50))]
    pub name: Option<String>,
    
    #[validate(range(min = 18))]
    pub age: Option<u8>,
}
```

## 🔧 自定义校验

### 自定义校验函数

```rust
use validator::ValidationError;

fn validate_username(username: &str) -> Result<(), ValidationError> {
    if username.contains("admin") {
        return Err(ValidationError::new("username_invalid"));
    }
    Ok(())
}

#[derive(Deserialize, Validate)]
pub struct CreateUserRequest {
    #[validate(custom = "validate_username")]
    pub username: String,
}
```

### 自定义错误消息

在 `iot-web-core/src/error.rs` 中的 `format_validation_error` 函数处理错误消息格式化。

## 📊 错误响应格式

当校验失败时，自动返回统一的错误格式：

```json
{
  "code": 400,
  "message": "name字段长度必须在1-50之间; email必须是有效的邮箱地址"
}
```

## ⚙️ 实现原理

### Validated Extractor 的实现

```rust
// crates/iot-web-core/src/validate.rs

use axum::{async_trait, extract::{FromRequest, Json, Query, Request}};
use validator::Validate;

pub struct Validated<T>(pub T);

// 为 JSON 实现 FromRequest
#[async_trait]
impl<S, T> FromRequest<S> for Validated<Json<T>>
where
    T: DeserializeOwned + Validate,
    S: Send + Sync,
{
    type Rejection = WebError;

    async fn from_request(req: Request, state: &S) -> Result<Self, Self::Rejection> {
        let Json(value) = Json::<T>::from_request(req, state).await
            .map_err(|e| WebError::BadRequest(format!("JSON 解析失败: {}", e)))?;
        
        value.validate().map_err(WebError::from)?;
        
        Ok(Validated(Json(value)))
    }
}

// 为 Query 实现 FromRequest
#[async_trait]
impl<S, T> FromRequest<S> for Validated<Query<T>>
where
    T: DeserializeOwned + Validate,
    S: Send + Sync,
{
    type Rejection = WebError;

    async fn from_request(req: Request, state: &S) -> Result<Self, Self::Rejection> {
        let Query(value) = Query::<T>::from_request(req, state).await
            .map_err(|e| WebError::BadRequest(format!("Query 参数解析失败: {}", e)))?;
        
        value.validate().map_err(WebError::from)?;
        
        Ok(Validated(Query(value)))
    }
}
```

## 🎓 最佳实践

### 1. 总是在请求结构体上添加 #[derive(Validate)]

```rust
#[derive(Debug, Deserialize, Validate)]
pub struct CreateRequest {
    // ...
}
```

### 2. 使用有意义的校验规则

```rust
// ✅ 好的示例
#[validate(length(min = 1, max = 64))]
pub code: String,

// ❌ 避免过于宽松
#[validate(length(max = 10000))]
pub code: String,
```

### 3. 为可选字段提供合理的默认值

```rust
pub async fn list_items(
    Validated(Query(query)): Validated<Query<ListQuery>>,
) -> WebResult<Json<ApiResponse<PagedResponse<Item>>>> {
    let page = query.page.unwrap_or(1);
    let page_size = query.page_size.unwrap_or(20).min(100);
    // ...
}
```

### 4. 组合使用多个 Extractor

```rust
pub async fn update_item(
    State(pool): State<DbPool>,
    Path(id): Path<i64>,
    Validated(Json(req)): Validated<Json<UpdateRequest>>,
) -> WebResult<Json<ApiResponse<Item>>> {
    // id 来自 Path
    // req 来自 JSON，已校验
}
```

## 📚 参考资源

- [validator crate 文档](https://docs.rs/validator/)
- [Axum Extractors](https://docs.rs/axum/latest/axum/extract/index.html)
- `crates/iot-web-core/src/validate.rs` - Validated 实现
- `crates/iot-web-core/src/error.rs` - 错误处理

## 🔄 迁移指南

如果现有代码使用了手动校验，按以下步骤迁移：

1. **修改函数签名**:
   ```rust
   // 之前
   Json(req): Json<CreateRequest>
   // 之后
   Validated(Json(req)): Validated<Json<CreateRequest>>
   ```

2. **删除手动校验代码**:
   ```rust
   // 删除这一行
   req.validate().map_err(ApiError::from)?;
   ```

3. **确保导入 Validated**:
   ```rust
   use iot_web_core::Validated;
   ```

4. **测试**: 确保校验仍然正常工作

---

**更新日期**: 2024-12-20  
**维护者**: 开发团队
