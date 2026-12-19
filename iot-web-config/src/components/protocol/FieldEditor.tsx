import { useState } from 'react';
import { Button, Space, Modal, Form, Input, Select, InputNumber, Switch, Collapse } from 'antd';
import {
    PlusOutlined,
    DeleteOutlined,
    EditOutlined,
    CopyOutlined,
} from '@ant-design/icons';

interface FieldDefinition {
    name?: string;
    type: string;
    title?: string;
    // 基础参数
    len?: number;
    endian?: 'big' | 'little';
    fixed_value?: string;
    // 字符串参数
    trim?: boolean;
    charset?: string;
    // 数值参数（高级）
    scale?: number;
    offset?: number;
    unit?: string;
    enum?: Record<string, string>;
    // 时间参数
    layout?: string[];
    // 标记
    is_check_sum?: boolean;
    is_length_sum?: boolean;
    // 组合类型
    fields?: FieldDefinition[];
    [key: string]: any;
}

interface FieldEditorProps {
    value?: FieldDefinition[];
    onChange?: (value: FieldDefinition[]) => void;
}

const FIELD_TYPES = [
    { label: '整数类型', options: [
        { label: 'unsigned (无符号整数)', value: 'unsigned' },
        { label: 'signed (有符号整数)', value: 'signed' },
    ]},
    { label: '字符串类型', options: [
        { label: 'ascii (ASCII字符串)', value: 'ascii' },
        { label: 'hex (十六进制字符串)', value: 'hex' },
        { label: 'bytes (原始字节)', value: 'bytes' },
        { label: 'bcd (BCD码)', value: 'bcd' },
    ]},
    { label: '特殊类型', options: [
        { label: 'datetime (时间)', value: 'datetime' },
        { label: 'checksum (校验和)', value: 'checksum' },
        { label: 'fixed (固定值)', value: 'fixed' },
        { label: 'skip (跳过字节)', value: 'skip' },
    ]},
    { label: '组合类型', options: [
        { label: 'struct (结构体)', value: 'struct' },
        { label: 'repeat (重复)', value: 'repeat' },
    ]},
];

const FieldEditor: React.FC<FieldEditorProps> = ({ value = [], onChange }) => {
    // Demo 数据
    const demoFields: FieldDefinition[] = [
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
            endian: 'big',
            is_check_sum: true,
        },
        {
            type: 'datetime',
            name: 'timestamp',
            title: '时间标签',
            len: 6,
            layout: ['ss', 'mi', 'hh', 'dd', 'MM', 'yy'],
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
        },
        {
            type: 'struct',
            name: 'data',
            title: '数据区',
            is_check_sum: true,
            fields: [
                {
                    type: 'unsigned',
                    name: 'temperature',
                    title: '温度',
                    len: 2,
                    endian: 'big',
                    scale: 0.1,
                    unit: '°C',
                },
                {
                    type: 'unsigned',
                    name: 'humidity',
                    title: '湿度',
                    len: 1,
                    unit: '%',
                },
            ],
        },
        {
            type: 'checksum',
            name: 'checksum',
            title: '校验和',
            checksum_algo: 'sum8',
            len: 1,
            endian: 'big',
        },
        {
            type: 'fixed',
            title: '结束符',
            fixed_value: '##',
            len: 2,
        },
    ];

    const [fields, setFields] = useState<FieldDefinition[]>(value.length > 0 ? value : demoFields);
    const [modalVisible, setModalVisible] = useState(false);
    const [editingField, setEditingField] = useState<FieldDefinition | null>(null);
    const [editingPath, setEditingPath] = useState<number[]>([]);
    const [selectedType, setSelectedType] = useState<string>('unsigned');
    const [form] = Form.useForm();

    // 转换为卡片展示（不用 Tree）
    const renderFieldCards = (fields: FieldDefinition[], parentPath: number[] = [], level: number = 0): React.ReactNode => {
        return fields.map((field, index) => {
            const currentPath = [...parentPath, index];
            const pathKey = currentPath.join('-');

            return (
                <div
                    key={pathKey}
                    className={`field-card ${level > 0 ? 'ml-6' : ''}`}
                    style={{ marginBottom: '6px' }}
                >
                    <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded px-3 py-2 hover:border-blue-400 dark:hover:border-blue-600 transition-colors">
                        <div className="flex items-center justify-between">
                            {/* 左侧：所有信息在一行，固定宽度对齐 */}
                            <div className="flex items-center gap-2 text-xs">
                                {/* 1. 字段标识 - 固定宽度 */}
                                {field.name && (
                                    <code className="px-1.5 py-0.5 bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200 rounded" style={{ width: '100px', display: 'inline-block' }}>
                                        {field.name}
                                    </code>
                                )}

                                {/* 2. 字段名称 - 固定宽度 */}
                                {field.title && (
                                    <span className="text-gray-700 dark:text-gray-300 font-medium" style={{ width: '80px', display: 'inline-block' }}>
                                        {field.title}
                                    </span>
                                )}

                                {/* 3. 字段类型 - 固定宽度 */}
                                <span className="px-2 py-0.5 bg-blue-500 text-white rounded font-medium" style={{ width: '70px', display: 'inline-block', textAlign: 'center' }}>
                                    {field.type}
                                </span>

                                {/* 4. 字段长度 - 固定宽度 */}
                                {field.len && (
                                    <span className="text-gray-500 dark:text-gray-400" style={{ width: '60px', display: 'inline-block' }}>
                                        len:<span className="text-gray-900 dark:text-gray-100 font-medium ml-0.5">{field.len}</span>
                                    </span>
                                )}

                                {/* 5. 端序 - 固定宽度 */}
                                {field.endian && (
                                    <span className="text-gray-500 dark:text-gray-400" style={{ width: '50px', display: 'inline-block' }}>
                                        {field.endian === 'big' ? '大端' : '小端'}
                                    </span>
                                )}

                                {/* 其他信息 */}
                                {field.fixed_value && (
                                    <span className="text-purple-600 dark:text-purple-400 font-mono">
                                        "{field.fixed_value}"
                                    </span>
                                )}
                                {field.checksum_algo && (
                                    <span className="text-gray-500 dark:text-gray-400">
                                        {field.checksum_algo.toUpperCase()}
                                    </span>
                                )}
                                {field.charset && (
                                    <span className="text-gray-500 dark:text-gray-400">
                                        {field.charset.toUpperCase()}
                                    </span>
                                )}
                                {field.scale && (
                                    <span className="text-purple-600 dark:text-purple-400">
                                        ×{field.scale}
                                    </span>
                                )}
                                {field.offset && (
                                    <span className="text-purple-600 dark:text-purple-400">
                                        {field.offset > 0 ? '+' : ''}{field.offset}
                                    </span>
                                )}
                                {field.unit && (
                                    <span className="text-green-600 dark:text-green-400">
                                        {field.unit}
                                    </span>
                                )}
                                {field.is_check_sum && (
                                    <span className="px-1.5 py-0.5 bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400 rounded">
                                        校验
                                    </span>
                                )}
                                {field.is_length_sum && (
                                    <span className="px-1.5 py-0.5 bg-cyan-100 dark:bg-cyan-900/30 text-cyan-700 dark:text-cyan-400 rounded">
                                        长度
                                    </span>
                                )}
                                {field.trim && (
                                    <span className="px-1.5 py-0.5 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 rounded">
                                        去尾
                                    </span>
                                )}
                            </div>

                            {/* 右侧：操作按钮 */}
                            <Space size={2}>
                                <Button
                                    size="small"
                                    type="text"
                                    icon={<PlusOutlined />}
                                    onClick={() => handleInsertBefore(currentPath)}
                                    title="插入"
                                    className="text-xs"
                                />
                                {['struct', 'repeat'].includes(field.type) && (
                                    <Button
                                        size="small"
                                        type="text"
                                        icon={<PlusOutlined />}
                                        onClick={() => handleAdd(currentPath)}
                                        title="添加子项"
                                        className="text-xs text-green-600 hover:text-green-700"
                                    />
                                )}
                                <Button
                                    size="small"
                                    type="text"
                                    icon={<EditOutlined />}
                                    onClick={() => handleEdit(field, currentPath)}
                                    title="编辑"
                                    className="text-xs"
                                />
                                <Button
                                    size="small"
                                    type="text"
                                    icon={<CopyOutlined />}
                                    onClick={() => handleCopy(currentPath)}
                                    title="复制"
                                    className="text-xs"
                                />
                                <Button
                                    size="small"
                                    type="text"
                                    danger
                                    icon={<DeleteOutlined />}
                                    onClick={() => handleDelete(currentPath)}
                                    title="删除"
                                    className="text-xs"
                                />
                            </Space>
                        </div>
                    </div>

                    {/* 递归渲染子字段 */}
                    {field.fields && field.fields.length > 0 && (
                        <div className="mt-1">
                            {renderFieldCards(field.fields, currentPath, level + 1)}
                        </div>
                    )}
                </div>
            );
        });
    };

    const handleAdd = (path: number[]) => {
        setEditingField(null);
        setEditingPath(path);
        form.resetFields();
        setModalVisible(true);
    };

    const handleInsertBefore = (path: number[]) => {
        setEditingField(null);
        setEditingPath([...path, -1]); // -1 表示在此位置之前插入
        form.resetFields();
        setModalVisible(true);
    };

    const handleEdit = (field: FieldDefinition, path: number[]) => {
        setEditingField(field);
        setEditingPath(path);

        const formValues: any = { ...field };

        // 枚举映射转为文本
        if (field.enum) {
            formValues.enum_text = Object.entries(field.enum)
                .map(([k, v]) => `${k}=${v}`)
                .join(',');
        }

        // 时间布局转为文本
        if (field.layout && Array.isArray(field.layout)) {
            formValues.layout_text = field.layout.join(',');
        }

        form.setFieldsValue(formValues);
        setSelectedType(field.type);
        setModalVisible(true);
    };

    const handleCopy = (path: number[]) => {
        const field = getFieldByPath(fields, path);
        if (field) {
            const parentPath = path.slice(0, -1);
            const newFields = [...fields];
            const targetArray = parentPath.length === 0
                ? newFields
                : (getFieldByPath(newFields, parentPath) as any).fields;
            targetArray.splice(path[path.length - 1] + 1, 0, { ...field });
            setFields(newFields);
            onChange?.(newFields);
        }
    };

    const handleDelete = (path: number[]) => {
        const parentPath = path.slice(0, -1);
        const index = path[path.length - 1];
        const newFields = [...fields];

        if (parentPath.length === 0) {
            newFields.splice(index, 1);
        } else {
            const parent = getFieldByPath(newFields, parentPath) as any;
            if (parent.fields) {
                parent.fields.splice(index, 1);
            }
        }

        setFields(newFields);
        onChange?.(newFields);
    };

    const handleSave = async () => {
        try {
            const values = await form.validateFields();
            const newField: FieldDefinition = { ...values };

            // 枚举映射文本转对象
            if (values.enum_text) {
                const enumMap: Record<string, string> = {};
                values.enum_text.split(',').forEach((pair: string) => {
                    const [key, val] = pair.split('=');
                    if (key && val) {
                        enumMap[key.trim()] = val.trim();
                    }
                });
                newField.enum = enumMap;
                delete newField.enum_text;
            }

            // 时间布局文本转数组
            if (values.layout_text) {
                newField.layout = values.layout_text.split(',').map((s: string) => s.trim());
                delete newField.layout_text;
            }

            // 清理空值
            Object.keys(newField).forEach(key => {
                if (newField[key] === undefined || newField[key] === '' || newField[key] === false) {
                    delete newField[key];
                }
            });

            const newFields = [...fields];

            if (editingField) {
                updateFieldByPath(newFields, editingPath, newField);
            } else {
                // 检查是否是插入操作（path 最后一个元素为 -1）
                const isInsert = editingPath.length > 0 && editingPath[editingPath.length - 1] === -1;

                if (isInsert) {
                    // 插入操作
                    const parentPath = editingPath.slice(0, -2);
                    const insertIndex = editingPath[editingPath.length - 2];

                    if (parentPath.length === 0) {
                        // 插入到根级别
                        newFields.splice(insertIndex, 0, newField);
                    } else {
                        const parent = getFieldByPath(newFields, parentPath) as any;
                        if (parent.fields) {
                            parent.fields.splice(insertIndex, 0, newField);
                        }
                    }
                } else if (editingPath.length === 0) {
                    // 添加到根级别末尾
                    newFields.push(newField);
                } else {
                    // 添加到子字段末尾
                    const parent = getFieldByPath(newFields, editingPath) as any;
                    if (!parent.fields) {
                        parent.fields = [];
                    }
                    parent.fields.push(newField);
                }
            }

            setFields(newFields);
            onChange?.(newFields);
            setModalVisible(false);
        } catch (error) {
            console.error('Validation failed:', error);
        }
    };

    const getFieldByPath = (fields: FieldDefinition[], path: number[]): FieldDefinition | null => {
        let current: any = fields;
        for (const index of path) {
            if (!current[index]) return null;
            current = current[index];
        }
        return current;
    };

    const updateFieldByPath = (fields: FieldDefinition[], path: number[], newField: FieldDefinition) => {
        let current: any = fields;
        for (let i = 0; i < path.length - 1; i++) {
            current = current[path[i]].fields || current[path[i]];
        }
        current[path[path.length - 1]] = { ...current[path[path.length - 1]], ...newField };
    };

    const renderFormItems = (fieldType: string) => {
        const isComposite = ['struct', 'repeat'].includes(fieldType);
        const isFixed = fieldType === 'fixed';
        const isChecksum = fieldType === 'checksum';
        const isString = ['ascii', 'hex'].includes(fieldType);
        const isNumeric = ['unsigned', 'signed'].includes(fieldType);
        const needsEndian = isNumeric || isChecksum; // 整数和校验和都需要字节序

        return (
            <>
                {/* 第一行：字段名称 + 字段标识 */}
                <div className="grid grid-cols-2 gap-4">
                    <Form.Item
                        label="字段名称"
                        name="title"
                        rules={[{ required: true, message: '请输入字段名称' }]}
                        tooltip="中文名称，便于理解"
                    >
                        <Input placeholder="设备编号" />
                    </Form.Item>

                    <Form.Item
                        label="字段标识"
                        name="name"
                        rules={!['skip', 'fixed'].includes(fieldType) ? [{ required: true, message: '请输入标识' }] : []}
                        tooltip="英文标识符，解析后的JSON字段名"
                    >
                        <Input placeholder="device_id" disabled={['skip'].includes(fieldType)} />
                    </Form.Item>
                </div>

                {/* 第二行：字段类型 + 字节长度 */}
                <div className="grid grid-cols-2 gap-4">
                    <Form.Item label="字段类型" name="type" rules={[{ required: true, message: '请选择类型' }]}>
                        <Select placeholder="选择字段类型" onChange={setSelectedType}>
                            {FIELD_TYPES.map(group => (
                                <Select.OptGroup key={group.label} label={group.label}>
                                    {group.options.map(opt => (
                                        <Select.Option key={opt.value} value={opt.value}>
                                            {opt.label}
                                        </Select.Option>
                                    ))}
                                </Select.OptGroup>
                            ))}
                        </Select>
                    </Form.Item>

                    {!isComposite && (
                        <Form.Item
                            label="字节长度"
                            name="len"
                            rules={[{ required: true, message: '请输入长度' }]}
                            tooltip="该字段占用的字节数"
                        >
                            <InputNumber
                                min={1}
                                max={1024}
                                style={{ width: '100%' }}
                                placeholder="如 1, 2, 4, 12"
                            />
                        </Form.Item>
                    )}
                </div>

                {/* 固定值内容 */}
                {isFixed && (
                    <div className="grid grid-cols-2 gap-4">
                        <Form.Item
                            label="固定值内容"
                            name="fixed_value"
                            rules={[{ required: true, message: '请输入固定值' }]}
                            tooltip="固定的字节内容，如启动符 @@ 或十六进制 4040"
                        >
                            <Input placeholder="@@ 或 4040" />
                        </Form.Item>
                        <div />
                    </div>
                )}

                {/* 校验和算法（仅 checksum 类型显示）*/}
                {isChecksum && (
                    <div className="grid grid-cols-2 gap-4">
                        <Form.Item
                            label="校验和算法"
                            name="checksum_algo"
                            rules={[{ required: true, message: '请选择校验和算法' }]}
                            tooltip="计算校验和使用的算法"
                        >
                            <Select placeholder="选择算法">
                                <Select.Option value="sum8">Sum8 (字节累加取低8位)</Select.Option>
                                <Select.Option value="xor">XOR (字节异或)</Select.Option>
                                <Select.Option value="crc8">CRC8</Select.Option>
                                <Select.Option value="crc16">CRC16</Select.Option>
                                <Select.Option value="crc32">CRC32</Select.Option>
                            </Select>
                        </Form.Item>
                        <div />
                    </div>
                )}

                {/* 第三行：字节序 */}
                {!isComposite && needsEndian && (
                    <div className="grid grid-cols-2 gap-4">
                        <Form.Item
                            label="字节序"
                            name="endian"
                            rules={[{ required: true, message: '请选择字节序' }]}
                            tooltip="多字节数据的存储顺序"
                        >
                            <Select placeholder="选择字节序">
                                <Select.Option value="big">大端（高位在前）</Select.Option>
                                <Select.Option value="little">小端（低位在前）</Select.Option>
                            </Select>
                        </Form.Item>
                        <div />
                    </div>
                )}

                {/* 字符串参数 */}
                {isString && (
                    <div className="grid grid-cols-2 gap-4">
                        <Form.Item label="字符集" name="charset" tooltip="字符编码方式">
                            <Select allowClear placeholder="默认 UTF-8">
                                <Select.Option value="utf8">UTF-8</Select.Option>
                                <Select.Option value="gbk">GBK</Select.Option>
                                <Select.Option value="ascii">ASCII</Select.Option>
                            </Select>
                        </Form.Item>
                        <Form.Item
                            label="去除尾部空格/0"
                            name="trim"
                            valuePropName="checked"
                            tooltip="去除字符串尾部的空格和 \0 字符"
                        >
                            <Switch />
                        </Form.Item>
                    </div>
                )}

                {/* 时间布局 */}
                {fieldType === 'datetime' && (
                    <Form.Item
                        label="时间布局"
                        name="layout_text"
                        initialValue="ss,mi,hh,dd,MM,yy"
                        tooltip="时间字段的字节顺序：秒,分,时,日,月,年"
                    >
                        <Input placeholder="ss,mi,hh,dd,MM,yy" />
                    </Form.Item>
                )}

                {/* 第四行：校验和计算 + 长度计算 */}
                {!isComposite && !isChecksum && (
                    <div className="grid grid-cols-2 gap-4">
                        <Form.Item
                            label="参与校验和计算"
                            name="is_check_sum"
                            valuePropName="checked"
                            tooltip="勾选后，该字段的字节会参与校验和计算"
                        >
                            <Switch />
                        </Form.Item>
                        <Form.Item
                            label="参与长度计算"
                            name="is_length_sum"
                            valuePropName="checked"
                            tooltip="勾选后，该字段会包含在长度字段的计算范围内"
                        >
                            <Switch />
                        </Form.Item>
                    </div>
                )}

                {/* 高级配置 */}
                {isNumeric && (
                    <Collapse
                        ghost
                        className="mt-2"
                        items={[{
                            key: 'advanced',
                            label: '高级配置（缩放、偏移、枚举等）',
                            children: (
                                <div className="space-y-4">
                                    <div className="grid grid-cols-3 gap-4">
                                        <Form.Item
                                            label="缩放系数"
                                            name="scale"
                                            tooltip="原始值乘以此系数。如温度传感器返回 235，系数 0.1 → 23.5"
                                        >
                                            <InputNumber
                                                step={0.01}
                                                style={{ width: '100%' }}
                                                placeholder="0.1"
                                            />
                                        </Form.Item>
                                        <Form.Item
                                            label="偏移量"
                                            name="offset"
                                            tooltip="缩放后加上偏移。如温度传感器 -40°C 基准"
                                        >
                                            <InputNumber
                                                style={{ width: '100%' }}
                                                placeholder="-40"
                                            />
                                        </Form.Item>
                                        <Form.Item
                                            label="单位"
                                            name="unit"
                                            tooltip="数值的单位"
                                        >
                                            <Input placeholder="°C" />
                                        </Form.Item>
                                    </div>
                                    <Form.Item
                                        label="枚举映射"
                                        name="enum_text"
                                        tooltip="将数值映射为文本。格式: 0=离线,1=在线,2=故障"
                                    >
                                        <Input placeholder="0=离线,1=在线,2=故障" />
                                    </Form.Item>
                                    <div className="text-xs text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-gray-800 p-3 rounded">
                                        <div className="mb-1">💡 <strong>计算公式</strong>：显示值 = (原始值 × 缩放系数) + 偏移量</div>
                                        <div>💡 <strong>枚举用途</strong>：将状态码显示为文本，如设备状态 1 → "在线"</div>
                                    </div>
                                </div>
                            ),
                        }]}
                    />
                )}

                {/* 组合类型提示 */}
                {isComposite && (
                    <div className="text-sm text-gray-500 dark:text-gray-400 bg-blue-50 dark:bg-blue-900 p-3 rounded mt-2">
                        💡 保存后可以在树中点击该字段的 "+" 按钮添加子字段
                    </div>
                )}
            </>
        );
    };

    return (
        <div className="w-full space-y-3">
            {fields.length > 0 ? (
                <>
                    {renderFieldCards(fields)}
                    <Button
                        type="dashed"
                        block
                        size="large"
                        icon={<PlusOutlined />}
                        onClick={() => handleAdd([])}
                        className="mt-4"
                    >
                        添加字段
                    </Button>
                </>
            ) : (
                <div className="text-center py-16 bg-gray-50 dark:bg-gray-800/50 rounded-lg border-2 border-dashed border-gray-300 dark:border-gray-700">
                    <div className="text-gray-400 dark:text-gray-500 mb-4">
                        <svg className="mx-auto h-12 w-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 13h6m-3-3v6m5 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                    </div>
                    <p className="text-gray-500 dark:text-gray-400 mb-4">暂无字段</p>
                    <Button type="primary" icon={<PlusOutlined />} onClick={() => handleAdd([])}>
                        添加第一个字段
                    </Button>
                </div>
            )}

            <Modal
                title={editingField ? '编辑字段' : '添加字段'}
                open={modalVisible}
                onOk={handleSave}
                onCancel={() => setModalVisible(false)}
                width={700}
                destroyOnClose
            >
                <Form
                    form={form}
                    layout="vertical"
                    initialValues={{ type: 'unsigned' }}
                    className="protocol-field-form"
                >
                    {renderFormItems(selectedType)}
                </Form>
                <style>{`
                    .protocol-field-form .ant-form-item {
                        margin-bottom: 16px;
                    }
                    .protocol-field-form .ant-row.ant-form-item:last-child {
                        margin-bottom: 0;
                    }
                `}</style>
            </Modal>
        </div>
    );
};

export default FieldEditor;
