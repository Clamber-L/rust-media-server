-- 消防报警协议
INSERT INTO iot_protocol (code, name, transport, enabled, definition) VALUES (
  'fire_protocol_v1',
  '消防报警协议 v1.0',
  'tcp',
  1,
  '{
    "transport": {
      "type": "tcp",
      "port": 9001,
      "framing": {
        "mode": "start_length",
        "start": "4040",
        "end": "2323",
        "length_field": {
          "offset": 24,
          "size": 2,
          "endian": "little"
        },
        "length_adjust": 30,
        "max_frame_len": 1024
      },
      "idle_timeout_secs": 300
    },
    "checksum": {
      "algo": "sum8",
      "from": 1,
      "to_end": -3,
      "at_end": -3
    },
    "frame": [
      {"type": "fixed", "title": "帧头", "fixed_value": "@@", "len": 2},
      {"type": "unsigned", "name": "seq", "title": "流水号", "len": 2, "endian": "little", "is_check_sum": true},
      {"type": "unsigned", "name": "version_major", "title": "版本号主", "len": 1, "is_check_sum": true},
      {"type": "unsigned", "name": "version_minor", "title": "版本号次", "len": 1, "is_check_sum": true},
      {"type": "datetime", "name": "timestamp", "title": "时间标签", "len": 6, "layout": ["ss", "mi", "hh", "dd", "MM", "yy"], "is_check_sum": true},
      {"type": "bytes", "name": "src_addr", "title": "源地址", "len": 6, "is_check_sum": true},
      {"type": "bytes", "name": "dst_addr", "title": "目的地址", "len": 6, "is_check_sum": true},
      {"type": "unsigned", "name": "adu_len", "title": "ADU长度", "len": 2, "endian": "little", "is_check_sum": true, "is_length_sum": true},
      {"type": "unsigned", "name": "cmd", "title": "命令字", "len": 1, "is_check_sum": true, "is_cmd_field": true},
      {"type": "unsigned", "name": "type_flag", "title": "类型标志", "len": 1, "is_check_sum": true, "is_msg_type_field": true},
      {"type": "unsigned", "name": "obj_count", "title": "对象数目", "len": 1, "is_check_sum": true},
      {"type": "unsigned", "name": "system_type", "title": "系统类型", "len": 1, "is_check_sum": true},
      {"type": "unsigned", "name": "system_addr", "title": "系统地址", "len": 1, "is_check_sum": true},
      {"type": "unsigned", "name": "system_status", "title": "系统状态", "len": 2, "endian": "little", "is_check_sum": true},
      {"type": "datetime", "name": "body_timestamp", "title": "信息体时间标签", "len": 6, "layout": ["ss", "mi", "hh", "dd", "MM", "yy"], "is_check_sum": true},
      {"type": "checksum", "name": "checksum", "title": "校验和", "checksum_algo": "sum8", "len": 1, "endian": "big"},
      {"type": "fixed", "title": "帧尾", "fixed_value": "##", "len": 2}
    ],
    "identity": {
      "device_id": "src_addr",
      "seq": "seq"
    },
    "kafka_topic": "iot.up.fire_protocol",
    "replies": {},
    "rules": []
  }'
) ON DUPLICATE KEY UPDATE
  name = VALUES(name),
  transport = VALUES(transport),
  enabled = VALUES(enabled),
  definition = VALUES(definition);
