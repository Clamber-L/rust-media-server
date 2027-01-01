-- 修改协议表结构：将 transport 改为端口号，添加 trans_type 字段

-- 1. 添加新的 trans_type 字段
ALTER TABLE iot_protocol
ADD COLUMN trans_type VARCHAR(16) NOT NULL DEFAULT 'tcp' COMMENT '传输类型: tcp | udp | mqtt'
AFTER transport;

-- 2. 修改 transport 字段为端口号（先添加临时字段）
ALTER TABLE iot_protocol
ADD COLUMN port INT NOT NULL DEFAULT 9001 COMMENT '传输端口号'
AFTER name;

-- 3. 如果有数据，从旧 transport 字段迁移到 trans_type
UPDATE iot_protocol SET trans_type = transport WHERE transport IN ('tcp', 'udp', 'mqtt');

-- 4. 删除旧的 transport 字段
ALTER TABLE iot_protocol DROP COLUMN transport;

-- 5. 将 port 字段重命名为 transport
ALTER TABLE iot_protocol CHANGE COLUMN port transport INT NOT NULL COMMENT '传输端口号';

-- 6. 更新索引
DROP INDEX idx_transport ON iot_protocol;
CREATE INDEX idx_trans_type ON iot_protocol(trans_type);
