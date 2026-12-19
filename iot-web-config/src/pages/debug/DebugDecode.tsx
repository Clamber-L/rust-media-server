import { Card, Form, Input, Button, Select, message, Alert, Table } from 'antd';
import { PlayCircleOutlined, ClearOutlined } from '@ant-design/icons';
import { useState } from 'react';

const { TextArea } = Input;

interface DecodeResult {
    success: boolean;
    data?: any;
    fields?: Array<{
        path: string;
        offset: number;
        len: number;
        raw_hex: string;
        value: any;
    }>;
    warnings?: string[];
    error?: string;
}

const DebugDecode = () => {
    const [form] = Form.useForm();
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState<DecodeResult | null>(null);

    const handleDecode = async () => {
        try {
            const values = await form.validateFields();
            setLoading(true);

            // TODO: 调用真实 API POST /api/v1/debug/decode
            // 这里暂时模拟返回结果
            setTimeout(() => {
                const mockResult: DecodeResult = {
                    success: true,
                    data: {
                        seq: 1,
                        device_id: '000123456789',
                        cmd: 2,
                        time: '2026-12-19T10:00:00Z',
                    },
                    fields: [
                        {
                            path: 'seq',
                            offset: 2,
                            len: 2,
                            raw_hex: '0100',
                            value: 1,
                        },
                        {
                            path: 'device_id',
                            offset: 10,
                            len: 12,
                            raw_hex: '303030313233343536373839',
                            value: '000123456789',
                        },
                        {
                            path: 'cmd',
                            offset: 22,
                            len: 1,
                            raw_hex: '02',
                            value: 2,
                        },
                    ],
                    warnings: [],
                };

                setResult(mockResult);
                setLoading(false);
                message.success('解码成功');
            }, 500);
        } catch (error) {
            message.error('请检查输入内容');
        }
    };

    const handleClear = () => {
        form.resetFields();
        setResult(null);
    };

    const fieldColumns = [
        {
            title: '字段路径',
            dataIndex: 'path',
            key: 'path',
            width: 200,
        },
        {
            title: '偏移',
            dataIndex: 'offset',
            key: 'offset',
            width: 80,
        },
        {
            title: '长度',
            dataIndex: 'len',
            key: 'len',
            width: 80,
        },
        {
            title: '原始 Hex',
            dataIndex: 'raw_hex',
            key: 'raw_hex',
            render: (hex: string) => (
                <code className="text-xs bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded">
                    {hex}
                </code>
            ),
        },
        {
            title: '解析值',
            dataIndex: 'value',
            key: 'value',
            render: (value: any) => (
                <span className="font-medium">
                    {typeof value === 'object' ? JSON.stringify(value) : String(value)}
                </span>
            ),
        },
    ];

    return (
        <div className="w-full space-y-4">
            <Card title="解码测试" className="w-full">
                <Form form={form} layout="vertical">
                    <Form.Item
                        label="选择协议"
                        name="protocol"
                        rules={[{ required: true, message: '请选择协议' }]}
                    >
                        <Select placeholder="选择已配置的协议">
                            <Select.Option value="dahua_fire_v104">
                                大华消防协议 v1.04
                            </Select.Option>
                            {/* TODO: 动态加载协议列表 */}
                        </Select>
                    </Form.Item>

                    <Form.Item
                        label="输入 Hex 数据"
                        name="hex"
                        rules={[
                            { required: true, message: '请输入 Hex 数据' },
                            {
                                pattern: /^[0-9A-Fa-f\s]+$/,
                                message: '只允许十六进制字符（0-9, A-F, a-f）和空格',
                            },
                        ]}
                        tooltip="完整的帧数据，支持空格分隔"
                    >
                        <TextArea
                            rows={6}
                            placeholder="4040 0001 0103 0A0E 1113 0C13 303030313233343536373839 FFFFFFFFFFFF 0100 02 ..."
                            style={{ fontFamily: 'monospace', fontSize: '13px' }}
                        />
                    </Form.Item>

                    <Form.Item>
                        <div className="flex gap-2">
                            <Button
                                type="primary"
                                icon={<PlayCircleOutlined />}
                                onClick={handleDecode}
                                loading={loading}
                            >
                                解码
                            </Button>
                            <Button
                                icon={<ClearOutlined />}
                                onClick={handleClear}
                            >
                                清空
                            </Button>
                        </div>
                    </Form.Item>
                </Form>
            </Card>

            {result && (
                <>
                    {result.success ? (
                        <>
                            {result.warnings && result.warnings.length > 0 && (
                                <Alert
                                    message="解析警告"
                                    description={
                                        <ul className="list-disc list-inside">
                                            {result.warnings.map((w, i) => (
                                                <li key={i}>{w}</li>
                                            ))}
                                        </ul>
                                    }
                                    type="warning"
                                    showIcon
                                />
                            )}

                            <Card title="解码结果" size="small">
                                <pre className="bg-gray-50 dark:bg-gray-800 p-4 rounded overflow-x-auto">
                                    {JSON.stringify(result.data, null, 2)}
                                </pre>
                            </Card>

                            {result.fields && result.fields.length > 0 && (
                                <Card title="字段明细" size="small">
                                    <Table
                                        columns={fieldColumns}
                                        dataSource={result.fields}
                                        rowKey="path"
                                        pagination={false}
                                        size="small"
                                        scroll={{ x: 800 }}
                                    />
                                </Card>
                            )}
                        </>
                    ) : (
                        <Alert
                            message="解码失败"
                            description={result.error}
                            type="error"
                            showIcon
                        />
                    )}
                </>
            )}
        </div>
    );
};

export default DebugDecode;
