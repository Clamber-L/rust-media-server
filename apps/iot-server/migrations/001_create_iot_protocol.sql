-- 协议定义表
CREATE TABLE IF NOT EXISTS iot_protocol (
    id           BIGINT PRIMARY KEY AUTO_INCREMENT,
    code         VARCHAR(64)  NOT NULL UNIQUE COMMENT '协议唯一编码，如 dahua_fire_v104',
    name         VARCHAR(128) NOT NULL COMMENT '协议名称',
    transport    VARCHAR(16)  NOT NULL COMMENT '传输层类型: tcp | mqtt',
    enabled      TINYINT(1)   NOT NULL DEFAULT 1 COMMENT '是否启用',
    definition   JSON         NOT NULL COMMENT '协议定义（JSON 格式）',
    created_at   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    INDEX idx_transport (transport),
    INDEX idx_enabled (enabled)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='物联网协议定义表';
