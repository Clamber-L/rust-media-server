# 协议配置示例

## 示例：大华消防协议 GB26875

这是一个完整的物联网设备协议配置示例，展示了如何使用字段编辑器配置一个真实的协议。

### 协议结构

```
帧结构：
启动符(2) + 业务流水号(2) + 协议版本(2) + 时间标签(6) + 源地址(6) + 目的地址(6) + 
应用数据单元长度(2) + 命令字符(1) + 类型标志(1) + 信息对象数目(1) + 
应用数据单元(动态) + 校验和(1) + 结束符(2)
```

### 字段配置步骤

#### 1. 启动符
- **字段类型**: fixed (固定值)
- **字段标题**: 启动符
- **固定值**: @@ (或 4040)
- **数据应用类型**: 启动符
- **长度**: 2

#### 2. 业务流水号
- **字段类型**: u16
- **字段名称**: seq
- **字段标题**: 业务流水号
- **数据应用类型**: 流水号
- **字节序**: 小端
- **参与校验和**: 是

#### 3. 协议版本号
- **字段类型**: u16
- **字段名称**: protocol_version
- **字段标题**: 协议版本号
- **数据应用类型**: 协议版本
- **字节序**: 大端

#### 4. 时间标签
- **字段类型**: datetime
- **字段名称**: timestamp
- **字段标题**: 时间标签
- **数据应用类型**: 时间标签
- **时间布局**: ss,mi,hh,dd,MM,yy
- **参与校验和**: 是

#### 5. 源地址
- **字段类型**: hex
- **字段名称**: device_id
- **字段标题**: 源地址（设备ID）
- **数据应用类型**: 设备 ID
- **长度**: 6
- **参与校验和**: 是

#### 6. 目的地址
- **字段类型**: hex
- **字段名称**: destination_address
- **字段标题**: 目的地址
- **数据应用类型**: 目的地址
- **长度**: 6
- **参与校验和**: 是

#### 7. 应用数据单元长度
- **字段类型**: u16
- **字段名称**: app_len
- **字段标题**: 应用数据单元长度
- **数据应用类型**: 长度字段
- **字节序**: 小端
- **参与长度计算**: 是

#### 8. 命令字符
- **字段类型**: u8
- **字段名称**: cmd
- **字段标题**: 命令字符
- **数据应用类型**: 命令字符
- **枚举映射**: 2=上行数据,3=确认帧,4=查询帧
- **参与校验和**: 是

#### 9. 类型标志
- **字段类型**: u8
- **字段名称**: type_flag
- **字段标题**: 类型标志
- **数据应用类型**: 类型标志
- **参与校验和**: 是

#### 10. 信息对象数目
- **字段类型**: u8
- **字段名称**: object_count
- **字段标题**: 信息对象数目
- **数据应用类型**: 其他
- **参与校验和**: 是
- **参与长度计算**: 是

#### 11. 应用数据单元（结构体）
- **字段类型**: struct
- **字段名称**: app
- **字段标题**: 应用数据单元
- **数据应用类型**: 其他
- **参与校验和**: 是
- **参与长度计算**: 是

##### 11.1 子字段：信息对象（重复）
- **字段类型**: repeat
- **字段名称**: objects
- **字段标题**: 信息对象
- **重复次数**: {ref: "object_count"}
- **参与校验和**: 是

###### 11.1.1 信息对象内容（结构体）
- **字段类型**: struct
- **字段标题**: 对象数据

####### 信息体地址
- **字段类型**: u16
- **字段名称**: address
- **字段标题**: 信息体地址
- **字节序**: 小端

####### 数据（TLV 或其他，根据 type_flag）
- **字段类型**: tlv 或 switch
- **字段名称**: data
- 配置各种类型标志对应的 TLV 结构...

#### 12. 校验和
- **字段类型**: u8
- **字段名称**: checksum
- **字段标题**: 校验和
- **数据应用类型**: 校验和

#### 13. 结束符
- **字段类型**: fixed
- **字段标题**: 结束符
- **固定值**: ## (或 2323)
- **数据应用类型**: 结束符
- **长度**: 2

### 配置后的 JSON 结构

```json
{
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
  "frame": [
    {
      "type": "fixed",
      "title": "启动符",
      "fixed_value": "@@",
      "data_application_type": "start"
    },
    {
      "name": "seq",
      "type": "u16",
      "title": "业务流水号",
      "endian": "little",
      "data_application_type": "seq",
      "is_check_sum": true
    },
    {
      "name": "protocol_version",
      "type": "u16",
      "title": "协议版本号",
      "endian": "big",
      "data_application_type": "protocolVersion"
    },
    {
      "name": "timestamp",
      "type": "datetime",
      "title": "时间标签",
      "layout": ["ss", "mi", "hh", "dd", "MM", "yy"],
      "data_application_type": "timestamp",
      "is_check_sum": true
    },
    {
      "name": "device_id",
      "type": "hex",
      "title": "源地址",
      "len": 6,
      "data_application_type": "deviceId",
      "is_check_sum": true
    },
    {
      "name": "destination_address",
      "type": "hex",
      "title": "目的地址",
      "len": 6,
      "data_application_type": "destinationAddress",
      "is_check_sum": true
    },
    {
      "name": "app_len",
      "type": "u16",
      "title": "应用数据单元长度",
      "endian": "little",
      "data_application_type": "length",
      "is_length_sum": true
    },
    {
      "name": "cmd",
      "type": "u8",
      "title": "命令字符",
      "data_application_type": "commandCharacter",
      "enum": {
        "2": "上行数据",
        "3": "确认帧",
        "4": "查询帧"
      },
      "is_check_sum": true
    },
    {
      "name": "type_flag",
      "type": "u8",
      "title": "类型标志",
      "data_application_type": "commandLine",
      "is_check_sum": true
    },
    {
      "name": "object_count",
      "type": "u8",
      "title": "信息对象数目",
      "data_application_type": "other",
      "is_check_sum": true,
      "is_length_sum": true
    },
    {
      "name": "app",
      "type": "struct",
      "title": "应用数据单元",
      "data_application_type": "other",
      "is_check_sum": true,
      "is_length_sum": true,
      "fields": [
        {
          "name": "objects",
          "type": "repeat",
          "title": "信息对象",
          "count": { "ref": "object_count" },
          "item": {
            "type": "struct",
            "fields": [
              {
                "name": "address",
                "type": "u16",
                "title": "信息体地址",
                "endian": "little"
              },
              {
                "name": "data",
                "type": "tlv",
                "title": "数据",
                "tag": { "size": 2, "endian": "little" },
                "len": { "size": 2, "endian": "little" },
                "tags": {
                  "1": {
                    "name": "event",
                    "kind": "container"
                  },
                  "17": {
                    "name": "smoke_density",
                    "kind": "leaf",
                    "value": {
                      "type": "u16",
                      "endian": "little",
                      "scale": 0.01,
                      "unit": "%"
                    }
                  }
                }
              }
            ]
          }
        }
      ]
    },
    {
      "name": "checksum",
      "type": "u8",
      "title": "校验和",
      "data_application_type": "checksum"
    },
    {
      "type": "fixed",
      "title": "结束符",
      "fixed_value": "##",
      "data_application_type": "end"
    }
  ],
  "identity": {
    "device_id": "device_id",
    "seq": "seq"
  },
  "checksum": {
    "algo": "sum8",
    "from": 2,
    "to_end": -3,
    "at_end": -3
  }
}
```

### 使用说明

1. **基本信息**标签页：填写协议编码、名称、传输方式
2. **传输配置**标签页：配置 TCP 端口、分帧参数
3. **字段定义**标签页：
   - 点击"添加根字段"
   - 按顺序添加上述字段
   - 对于组合类型（struct/repeat），保存后点击 "+" 添加子字段
   - 树形结构会自动展示嵌套关系
4. **高级配置**标签页：配置 Kafka topic、校验和、回复模板等

### 注意事项

1. **字段顺序很重要**：解析时按顺序读取
2. **长度引用**：后面的字段可以引用前面的长度字段
3. **重复次数**：repeat 的 count 可以引用前面的计数字段
4. **校验和范围**：标记哪些字段参与校验和计算
5. **数据应用类型**：正确标记设备ID、流水号等关键字段

### 完整示例文件

完整的配置可以保存为 JSON 文件，用于：
- 导入其他系统
- 版本管理（Git）
- 备份恢复
- 批量配置
