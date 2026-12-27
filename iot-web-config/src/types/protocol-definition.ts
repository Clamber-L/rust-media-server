/**
 * 协议定义类型 - 与后端保持一致
 */

/** 协议完整定义 */
export interface ProtocolDefinition {
  /** 帧字段定义列表 */
  frame: FrameField[];
  /** 校验和配置 */
  checksum?: ChecksumConfig;
  /** 身份标识配置 */
  identity?: IdentityConfig;
  /** 传输层配置 */
  transport: TransportConfig;
  /** 规则列表 */
  rules?: string[];
  /** 回复消息定义 */
  replies?: Record<string, any>;
  /** Kafka 主题 */
  kafka_topic?: string;
}

/** 帧字段定义 */
export interface FrameField {
  /** 字段长度（字节数） */
  len: number;
  /** 字段类型 */
  type: FieldType;
  /** 字段标题/描述 */
  title: string;
  /** 字段名称（变量名） */
  name?: string;
  /** 固定值（用于 fixed 类型） */
  fixed_value?: string;
  /** 字节序 */
  endian?: Endian;
  /** 是否参与校验和计算 */
  is_check_sum?: boolean;
  /** 是否为长度字段 */
  is_length_sum?: boolean;
  /** 是否为命令字段 */
  is_cmd_field?: boolean;
  /** 是否为消息类型字段 */
  is_msg_type_field?: boolean;
  /** 时间格式布局（用于 datetime 类型） */
  layout?: string[];
  /** 校验和算法（用于 checksum 类型） */
  checksum_algo?: string;
}

/** 字段类型 */
export type FieldType =
  | 'fixed'
  | 'unsigned'
  | 'signed'
  | 'bytes'
  | 'datetime'
  | 'checksum'
  | 'string'
  | 'float';

/** 字节序 */
export type Endian = 'big' | 'little';

/** 校验和配置 */
export interface ChecksumConfig {
  /** 校验算法 */
  algo: string;
  /** 校验范围起始位置 */
  from: number;
  /** 校验字段位置（从末尾计算，负数） */
  at_end: number;
  /** 校验范围结束位置（从末尾计算，负数） */
  to_end: number;
}

/** 身份标识配置 */
export interface IdentityConfig {
  /** 流水号字段名 */
  seq: string;
  /** 设备ID字段名 */
  device_id: string;
}

/** 传输层配置 */
export interface TransportConfig {
  /** 传输类型 */
  type: TransportType;
  /** 端口号 */
  port: number;
  /** 分帧配置 */
  framing: FramingConfig;
  /** 空闲超时时间（秒） */
  idle_timeout_secs: number;
}

/** 传输类型 */
export type TransportType = 'tcp' | 'udp' | 'mqtt';

/** 分帧配置 */
export interface FramingConfig {
  /** 分帧模式 */
  mode: FramingMode;
  /** 帧起始标识（hex格式） */
  start: string;
  /** 帧结束标识（hex格式） */
  end: string;
  /** 长度字段配置 */
  length_field?: LengthFieldConfig;
  /** 长度调整值 */
  length_adjust?: number;
  /** 最大帧长度 */
  max_frame_len: number;
}

/** 分帧模式 */
export type FramingMode =
  | 'start_length'
  | 'start_end'
  | 'length_only'
  | 'fixed_length';

/** 长度字段配置 */
export interface LengthFieldConfig {
  /** 偏移量（字节） */
  offset: number;
  /** 长度字段大小（字节） */
  size: number;
  /** 字节序 */
  endian: Endian;
}

/** 创建默认协议定义 */
export function createDefaultProtocolDefinition(): ProtocolDefinition {
  return {
    frame: [
      {
        len: 2,
        type: 'fixed',
        title: '帧头',
        fixed_value: '@@',
        is_check_sum: false,
        is_length_sum: false,
        is_cmd_field: false,
        is_msg_type_field: false,
      },
      {
        len: 2,
        type: 'fixed',
        title: '帧尾',
        fixed_value: '##',
        is_check_sum: false,
        is_length_sum: false,
        is_cmd_field: false,
        is_msg_type_field: false,
      },
    ],
    transport: {
      type: 'tcp',
      port: 9001,
      framing: {
        mode: 'start_end',
        start: '4040',
        end: '2323',
        max_frame_len: 1024,
      },
      idle_timeout_secs: 300,
    },
  };
}
