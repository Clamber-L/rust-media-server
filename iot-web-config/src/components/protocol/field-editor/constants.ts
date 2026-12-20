export const FIELD_TYPES = [
    {
        label: '整数类型',
        options: [
            { label: 'unsigned (无符号整数)', value: 'unsigned' },
            { label: 'signed (有符号整数)', value: 'signed' },
        ],
    },
    {
        label: '字符串类型',
        options: [
            { label: 'ascii (ASCII字符串)', value: 'ascii' },
            { label: 'hex (十六进制字符串)', value: 'hex' },
            { label: 'bytes (原始字节)', value: 'bytes' },
            { label: 'bcd (BCD码)', value: 'bcd' },
        ],
    },
    {
        label: '特殊类型',
        options: [
            { label: 'datetime (时间)', value: 'datetime' },
            { label: 'checksum (校验和)', value: 'checksum' },
            { label: 'fixed (固定值)', value: 'fixed' },
            { label: 'skip (跳过字节)', value: 'skip' },
        ],
    },
    {
        label: '组合类型',
        options: [
            { label: 'struct (结构体)', value: 'struct' },
            { label: 'repeat (重复)', value: 'repeat' },
        ],
    },
];

export const DEMO_FIELDS = [
    {
        type: 'fixed',
        title: '启动符',
        fixed_value: '@@',
        len: 2,
    },
    {
        type: 'unsigned',
        name: 'seq',
        title: '流水号',
        len: 2,
        endian: 'big' as const,
        is_check_sum: true,
    },
    {
        type: 'ascii',
        name: 'device_id',
        title: '设备ID',
        len: 12,
        trim: true,
        is_check_sum: true,
    },
    {
        type: 'unsigned',
        name: 'cmd',
        title: '命令字',
        len: 1,
        is_check_sum: true,
        is_cmd_field: true,
    },
    {
        type: 'checksum',
        name: 'checksum',
        title: '校验和',
        checksum_algo: 'sum8',
        len: 1,
        endian: 'big' as const,
    },
    {
        type: 'fixed',
        title: '结束符',
        fixed_value: '##',
        len: 2,
    },
];
