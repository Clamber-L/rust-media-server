import { useState } from 'react';
import { Table, Button, Space, Modal, Form, Input, message } from 'antd';
import { PlusOutlined, DeleteOutlined, EditOutlined } from '@ant-design/icons';

interface ByteReplaceRule {
    from: string;
    to: string;
    description?: string;
}

interface ByteReplaceEditorProps {
    value?: ByteReplaceRule[];
    onChange?: (value: ByteReplaceRule[]) => void;
}

const ByteReplaceEditor: React.FC<ByteReplaceEditorProps> = ({ value = [], onChange }) => {
    const [rules, setRules] = useState<ByteReplaceRule[]>(value);
    const [modalVisible, setModalVisible] = useState(false);
    const [editingIndex, setEditingIndex] = useState<number | null>(null);
    const [form] = Form.useForm();

    const handleAdd = () => {
        setEditingIndex(null);
        form.resetFields();
        setModalVisible(true);
    };

    const handleEdit = (record: ByteReplaceRule, index: number) => {
        setEditingIndex(index);
        form.setFieldsValue(record);
        setModalVisible(true);
    };

    const handleDelete = (index: number) => {
        const newRules = rules.filter((_, i) => i !== index);
        setRules(newRules);
        onChange?.(newRules);
        message.success('删除成功');
    };

    const handleSave = async () => {
        try {
            const values = await form.validateFields();

            // 验证 HEX 格式
            const fromHex = values.from.toUpperCase().replace(/\s/g, '');
            const toHex = values.to.toUpperCase().replace(/\s/g, '');

            if (!/^[0-9A-F]+$/.test(fromHex) || fromHex.length % 2 !== 0) {
                message.error('原始字节格式错误，请输入偶数个十六进制字符');
                return;
            }

            if (!/^[0-9A-F]+$/.test(toHex) || toHex.length % 2 !== 0) {
                message.error('替换后字节格式错误，请输入偶数个十六进制字符');
                return;
            }

            const newRule: ByteReplaceRule = {
                from: fromHex,
                to: toHex,
                description: values.description,
            };

            let newRules: ByteReplaceRule[];
            if (editingIndex !== null) {
                newRules = [...rules];
                newRules[editingIndex] = newRule;
            } else {
                newRules = [...rules, newRule];
            }

            setRules(newRules);
            onChange?.(newRules);
            setModalVisible(false);
            message.success(editingIndex !== null ? '修改成功' : '添加成功');
        } catch (error) {
            console.error('Validation failed:', error);
        }
    };

    const columns = [
        {
            title: '原始字节（HEX）',
            dataIndex: 'from',
            key: 'from',
            render: (text: string) => (
                <code className="px-2 py-1 bg-gray-100 dark:bg-gray-800 rounded text-sm">
                    {text.match(/.{1,2}/g)?.join(' ')}
                </code>
            ),
        },
        {
            title: '替换为（HEX）',
            dataIndex: 'to',
            key: 'to',
            render: (text: string) => (
                <code className="px-2 py-1 bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 rounded text-sm">
                    {text.match(/.{1,2}/g)?.join(' ')}
                </code>
            ),
        },
        {
            title: '说明',
            dataIndex: 'description',
            key: 'description',
            render: (text: string) => text || '-',
        },
        {
            title: '操作',
            key: 'action',
            width: 150,
            render: (_: any, record: ByteReplaceRule, index: number) => (
                <Space size="small">
                    <Button
                        size="small"
                        type="text"
                        icon={<EditOutlined />}
                        onClick={() => handleEdit(record, index)}
                    >
                        编辑
                    </Button>
                    <Button
                        size="small"
                        type="text"
                        danger
                        icon={<DeleteOutlined />}
                        onClick={() => handleDelete(index)}
                    >
                        删除
                    </Button>
                </Space>
            ),
        },
    ];

    return (
        <div className="w-full">
            <div className="mb-3 flex items-center justify-end">
                <Button type="primary" size="small" icon={<PlusOutlined />} onClick={handleAdd}>
                    添加规则
                </Button>
            </div>

            <Table
                columns={columns}
                dataSource={rules}
                rowKey={(_, index) => `rule-${index}`}
                pagination={false}
                locale={{
                    emptyText: '暂无替换规则',
                }}
                size="small"
            />

            <Modal
                title={editingIndex !== null ? '编辑替换规则' : '添加替换规则'}
                open={modalVisible}
                onOk={handleSave}
                onCancel={() => setModalVisible(false)}
                width={500}
                destroyOnClose
            >
                <Form form={form} layout="vertical">
                    <Form.Item
                        label="原始字节（HEX）"
                        name="from"
                        rules={[{ required: true, message: '请输入原始字节' }]}
                        tooltip="要被替换的字节序列"
                    >
                        <Input
                            placeholder="7D5E"
                            style={{ fontFamily: 'monospace' }}
                            onChange={(e) => {
                                const value = e.target.value.toUpperCase().replace(/[^0-9A-F]/g, '');
                                form.setFieldValue('from', value);
                            }}
                        />
                    </Form.Item>

                    <Form.Item
                        label="替换为（HEX）"
                        name="to"
                        rules={[{ required: true, message: '请输入替换后的字节' }]}
                        tooltip="替换后的字节序列"
                    >
                        <Input
                            placeholder="7E"
                            style={{ fontFamily: 'monospace' }}
                            onChange={(e) => {
                                const value = e.target.value.toUpperCase().replace(/[^0-9A-F]/g, '');
                                form.setFieldValue('to', value);
                            }}
                        />
                    </Form.Item>

                    <Form.Item label="说明" name="description">
                        <Input placeholder="如：反转义启动符" />
                    </Form.Item>
                </Form>
            </Modal>
        </div>
    );
};

export default ByteReplaceEditor;
