export interface FieldDefinition {
    name?: string;
    type: string;
    title?: string;
    // 基础参数
    len?: number;
    endian?: 'big' | 'little';
    fixed_value?: string;
    checksum_algo?: string;
    // 字符串参数
    trim?: boolean;
    charset?: string;
    // 数值参数
    scale?: number;
    offset?: number;
    unit?: string;
    // 时间参数
    layout?: string[];
    // 标记
    is_check_sum?: boolean;
    is_length_sum?: boolean;
    is_cmd_field?: boolean;
    is_msg_type_field?: boolean;
    // 组合类型
    fields?: FieldDefinition[];
    // 其他
    [key: string]: any;
}

export interface FieldEditorProps {
    value?: FieldDefinition[];
    onChange?: (value: FieldDefinition[]) => void;
}
