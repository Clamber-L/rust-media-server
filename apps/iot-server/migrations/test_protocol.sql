-- 测试协议：简单固定长度帧
-- 用于快速验证 iot-server 启动和基本功能

INSERT INTO iot_protocol (code, name, transport, enabled, definition) VALUES (
  'test_simple',
  '测试协议-简单固定长度',
  'tcp',
  1,
  '{
    "transport": {
      "type": "tcp",
      "port": 9002,
      "framing": {
        "mode": "fixed",
        "length": 32,
        "max_frame_len": 32
      },
      "idle_timeout_secs": 300
    },
    "frame": [
      {"name": "device_id", "type": "ascii", "len": 12, "trim": true},
      {"name": "seq", "type": "u16", "endian": "big"},
      {"name": "cmd", "type": "u8"},
      {"name": "data", "type": "bytes", "len": 16},
      {"type": "skip", "len": 1}
    ],
    "identity": {
      "device_id": "device_id",
      "seq": "seq"
    },
    "kafka_topic": "iot.up.test_simple",
    "replies": {},
    "rules": []
  }'
) ON DUPLICATE KEY UPDATE
  name = VALUES(name),
  transport = VALUES(transport),
  enabled = VALUES(enabled),
  definition = VALUES(definition);
