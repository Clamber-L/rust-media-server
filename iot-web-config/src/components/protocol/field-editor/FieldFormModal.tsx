import { Modal, Form, Input, Select, InputNumber, Switch, Collapse } from 'antd';

import { FIELD_TYPES } from './constants';

interface FieldFormModalProps {
    visible: boolean;
    isEdit: boolean;
    fieldType: string;
    onTypeChange: (type: string) => void;
    onOk: () => void;
    onCancel: () => void;
    form: any;
}

const FieldFormModal: React.FC<FieldFormModalProps> = ({
    visible,
    isEdit,
    fieldType,
    onTypeChange,
    onOk,
    onCancel,
    form,
}) => {
    const isComposite = ['struct', 'repeat'].includes(fieldType);
    const isFixed = fieldType === 'fixed';
    const isChecksum = fieldType === 'checksum';
    const isString = ['ascii', 'hex'].includes(fieldType);
    const isNumeric = ['unsigned', 'signed'].includes(fieldType);
    const isDateTime = fieldType === 'datetime';
    const needsEndian = isNumeric || isChecksum;
    const showRoutingFlags = isNumeric || isString;

    return (
        <Modal
            title={isEdit ? '编辑字段' : '添加字段'}
            open={visible}
            onOk={onOk}
            onCancel={onCancel}
            width={700}
            destroyOnClose
        >
            <Form form={form} layout="vertical" initialValues={{ type: 'unsigned' }}>
                {/* 基本信息 */}
                <div className="grid grid-cols-2 gap-4">
                    <Form.Item
                        label="字段名称"
                        name="title"
                        rules={[{ required: true, message: '请输入字段名称' }]}
                    >
                        <Input placeholder="字段名称" />
                    </Form.Item>
                    <Form.Item
                        label="字段标识"
                        name="name"
                        rules={!['skip', 'fixed'].includes(fieldType) ? [{ required: true }] : []}
                    >
                        <Input placeholder="device_id" disabled={fieldType === 'skip'} />
                    </Form.Item>
                </div>

                {/* 类型和长度 */}
                <div className="grid grid-cols-2 gap-4">
                    <Form.Item label="字段类型" name="type" rules={[{ required: true }]}>
                        <Select onChange={onTypeChange}>
                            {FIELD_TYPES.map((group) => (
                                <Select.OptGroup key={group.label} label={group.label}>
                                    {group.options.map((opt) => (
                                        <Select.Option key={opt.value} value={opt.value}>
                                            {opt.label}
                                        </Select.Option>
                                    ))}
                                </Select.OptGroup>
                            ))}
                        </Select>
                    </Form.Item>
                    {!isComposite && (
                        <Form.Item label="字节长度" name="len" rules={[{ required: true }]}>
                            <InputNumber min={1} max={1024} style={{ width: '100%' }} />
                        </Form.Item>
                    )}
                </div>

                {/* 固定值 */}
                {isFixed && (
                    <Form.Item label="固定值内容" name="fixed_value" rules={[{ required: true }]}>
                        <Input placeholder="@@ 或 4040" />
                    </Form.Item>
                )}

                {/* 校验和算法 */}
                {isChecksum && (
                    <Form.Item label="校验和算法" name="checksum_algo" rules={[{ required: true }]}>
                        <Select>
                            <Select.Option value="sum8">Sum8</Select.Option>
                            <Select.Option value="xor">XOR</Select.Option>
                            <Select.Option value="crc16">CRC16</Select.Option>
                        </Select>
                    </Form.Item>
                )}

                {/* 字节序 */}
                {needsEndian && (
                    <Form.Item label="字节序" name="endian" rules={[{ required: true }]}>
                        <Select>
                            <Select.Option value="big">大端（高位在前）</Select.Option>
                            <Select.Option value="little">小端（低位在前）</Select.Option>
                        </Select>
                    </Form.Item>
                )}

                {/* 字符串选项 */}
                {isString && (
                    <div className="grid grid-cols-2 gap-4">
                        <Form.Item label="字符集" name="charset">
                            <Select allowClear placeholder="默认 UTF-8">
                                <Select.Option value="utf8">UTF-8</Select.Option>
                                <Select.Option value="gbk">GBK</Select.Option>
                            </Select>
                        </Form.Item>
                        <Form.Item label="去除尾部空格/0" name="trim" valuePropName="checked">
                            <Switch />
                        </Form.Item>
                    </div>
                )}

                {/* 时间布局 */}
                {isDateTime && (
                    <Form.Item label="时间布局" name="layout_text" initialValue="ss,mi,hh,dd,MM,yy">
                        <Input placeholder="ss,mi,hh,dd,MM,yy" />
                    </Form.Item>
                )}

                {/* 标记（一行4个） */}
                {!isComposite && !isChecksum && (
                    <div className="grid grid-cols-4 gap-4">
                        <Form.Item
                            label="参与校验和"
                            name="is_check_sum"
                            valuePropName="checked"
                            className="mb-0"
                        >
                            <Switch />
                        </Form.Item>
                        <Form.Item
                            label="参与长度"
                            name="is_length_sum"
                            valuePropName="checked"
                            className="mb-0"
                        >
                            <Switch />
                        </Form.Item>
                        {showRoutingFlags && (
                            <>
                                <Form.Item
                                    label="命令字字段"
                                    name="is_cmd_field"
                                    valuePropName="checked"
                                    className="mb-0"
                                >
                                    <Switch />
                                </Form.Item>
                                <Form.Item
                                    label="消息类型字段"
                                    name="is_msg_type_field"
                                    valuePropName="checked"
                                    className="mb-0"
                                >
                                    <Switch />
                                </Form.Item>
                            </>
                        )}
                    </div>
                )}

                {/* 高级配置 */}
                {isNumeric && (
                    <Collapse
                        ghost
                        items={[
                            {
                                key: 'advanced',
                                label: '高级配置（缩放、偏移）',
                                children: (
                                    <div className="grid grid-cols-3 gap-4">
                                        <Form.Item label="缩放系数" name="scale">
                                            <InputNumber
                                                step={0.01}
                                                style={{ width: '100%' }}
                                                placeholder="0.1"
                                            />
                                        </Form.Item>
                                        <Form.Item label="偏移量" name="offset">
                                            <InputNumber
                                                style={{ width: '100%' }}
                                                placeholder="-40"
                                            />
                                        </Form.Item>
                                        <Form.Item label="单位" name="unit">
                                            <Input placeholder="°C" />
                                        </Form.Item>
                                    </div>
                                ),
                            },
                        ]}
                    />
                )}

                {/* 组合类型提示 */}
                {isComposite && (
                    <div className="text-sm text-gray-500 bg-blue-50 dark:bg-blue-900/20 p-2 rounded">
                        💡 保存后可在列表中点击该字段的 "+" 添加子字段
                    </div>
                )}
            </Form>
        </Modal>
    );
};

export default FieldFormModal;
