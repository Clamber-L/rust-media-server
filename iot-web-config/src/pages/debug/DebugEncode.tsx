import { Card, Form, Input, Button, Select, message, Alert } from 'antd';
import { PlayCircleOutlined, ClearOutlined, CopyOutlined } from '@ant-design/icons';
import { useState } from 'react';

const { TextArea } = Input;

interface EncodeResult {
    success: boolean;
    hex?: string;
    error?: string;
}

const DebugEncode = () => {
    const [form] = Form.useForm();
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState<EncodeResult | null>(null);

    const handleEncode = async () => {
        try {
            const values = await form.validateFields();
            setLoading(true);

            // 验证 body 是否为有效 JSON
            try {
                JSON.parse(values.body);
            } catch (e) {
                message.error('参数 JSON 格式错误');
                setLoading(false);
                return;
            }

            // TODO: 调用真实 API POST /api/v1/debug/encode
            // 这里暂时模拟返回结果
            setTimeout(() => {
                const mockResult: EncodeResult = {
                    success: true,
                    hex: '4040 0001 0103 0A0E 1113 0C13 303030313233343536373839 FFFFFFFFFFFF 0100 03 00 AB 2323',
                };

                setResult(mockResult);
                setLoading(false);
                message.success('编码成功');
            }, 500);
        } catch (error) {
            message.error('请检查输入内容');
        }
    };

    const handleClear = () => {
        form.resetFields();
        setResult(null);
    };

    const handleCopy = () => {
        if (result?.hex) {
            navigator.clipboard.writeText(result.hex.replace(/\s/g, ''));
            message.success('已复制到剪贴板（已去除空格）');
        }
    };

    const fillExample = () => {
        form.setFieldsValue({
            protocol: 'dahua_fire_v104',
            reply: 'ack',
            req_hex: '4040 0001 0103 0A0E 1113 0C13 303030313233343536373839 FFFFFFFFFFFF 0100 02',
            body: JSON.stringify({ seq: 1 }, null, 2),
        });
    };

    return (
        <div className="w-full space-y-4">
            <Card
                title="编码测试"
                className="w-full"
                extra={
                    <Button size="small" onClick={fillExample}>
                        填充示例
                    </Button>
                }
            >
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
                        label="回复模板"
                        name="reply"
                        rules={[{ required: true, message: '请选择回复模板' }]}
                        tooltip="对应协议定义中 replies 的模板名称"
                    >
                        <Select placeholder="选择回复模板">
                            <Select.Option value="ack">确认帧 (ack)</Select.Option>
                            {/* TODO: 根据选中的协议动态加载 */}
                        </Select>
                    </Form.Item>

                    <Form.Item
                        label="触发帧 Hex（可选）"
                        name="req_hex"
                        tooltip="当模板使用 $req.* 引用原帧字段时必填"
                    >
                        <TextArea
                            rows={3}
                            placeholder="4040 0001 0103 ... （可选，用于 $req.* 取值）"
                            style={{ fontFamily: 'monospace', fontSize: '13px' }}
                        />
                    </Form.Item>

                    <Form.Item
                        label="参数 JSON"
                        name="body"
                        rules={[
                            { required: true, message: '请输入参数' },
                            {
                                validator: (_, value) => {
                                    if (!value) return Promise.resolve();
                                    try {
                                        JSON.parse(value);
                                        return Promise.resolve();
                                    } catch (e) {
                                        return Promise.reject(new Error('JSON 格式错误'));
                                    }
                                },
                            },
                        ]}
                        tooltip="供模板 $body.* 使用的参数"
                    >
                        <TextArea
                            rows={6}
                            placeholder={`{
  "seq": 1234,
  "status": 0
}`}
                            style={{ fontFamily: 'monospace', fontSize: '13px' }}
                        />
                    </Form.Item>

                    <Form.Item>
                        <div className="flex gap-2">
                            <Button
                                type="primary"
                                icon={<PlayCircleOutlined />}
                                onClick={handleEncode}
                                loading={loading}
                            >
                                编码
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
                        <Card
                            title="编码结果"
                            size="small"
                            extra={
                                <Button
                                    size="small"
                                    icon={<CopyOutlined />}
                                    onClick={handleCopy}
                                >
                                    复制
                                </Button>
                            }
                        >
                            <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded">
                                <div className="text-sm text-gray-500 dark:text-gray-400 mb-2">
                                    带空格（便于阅读）：
                                </div>
                                <code className="text-sm break-all">
                                    {result.hex}
                                </code>

                                <div className="text-sm text-gray-500 dark:text-gray-400 mt-4 mb-2">
                                    无空格（实际发送）：
                                </div>
                                <code className="text-sm break-all">
                                    {result.hex?.replace(/\s/g, '')}
                                </code>

                                <div className="text-sm text-gray-500 dark:text-gray-400 mt-4">
                                    总长度：{result.hex?.replace(/\s/g, '').length! / 2} 字节
                                </div>
                            </div>
                        </Card>
                    ) : (
                        <Alert
                            message="编码失败"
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

export default DebugEncode;
