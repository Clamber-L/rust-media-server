import { useParams, useNavigate } from 'react-router-dom';
import { Card, Button, Space, message, Form, Input, Select, Switch, InputNumber, Divider, Collapse } from 'antd';
import { SaveOutlined, DownloadOutlined, UploadOutlined } from '@ant-design/icons';
import { useState } from 'react';
import FieldEditor from '@/components/protocol/FieldEditor';
import ByteReplaceEditor from '@/components/protocol/ByteReplaceEditor';

const ProtocolEdit = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const isCreate = !id;
    const [form] = Form.useForm();
    const [transport, setTransport] = useState<'tcp' | 'mqtt'>('tcp');

    const handleSave = async () => {
        try {
            const values = await form.validateFields();
            console.log('保存协议:', values);
            // TODO: 调用真实 API
            message.success('保存成功');
        } catch (error) {
            message.error('请检查表单内容');
        }
    };

    const handleSaveAndExit = async () => {
        try {
            const values = await form.validateFields();
            console.log('保存并退出:', values);
            // TODO: 调用真实 API
            message.success('保存成功');
            navigate('/protocols/list');
        } catch (error) {
            message.error('请检查表单内容');
        }
    };

    const handleExport = () => {
        const values = form.getFieldsValue();
        const json = JSON.stringify(values, null, 2);
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${values.code || 'protocol'}.json`;
        a.click();
        URL.revokeObjectURL(url);
        message.success('导出成功');
    };

    const handleImport = () => {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.json';
        input.onchange = (e: any) => {
            const file = e.target.files[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = (event) => {
                    try {
                        const json = JSON.parse(event.target?.result as string);
                        form.setFieldsValue(json);
                        message.success('导入成功');
                    } catch (error) {
                        message.error('JSON 格式错误');
                    }
                };
                reader.readAsText(file);
            }
        };
        input.click();
    };

    return (
        <div className="w-full">
            {/* 顶部操作栏 */}
            <div className="flex items-center justify-end mb-4">
                <Space>
                    <Button
                        icon={<UploadOutlined />}
                        onClick={handleImport}
                    >
                        导入 JSON
                    </Button>
                    <Button
                        icon={<DownloadOutlined />}
                        onClick={handleExport}
                    >
                        导出 JSON
                    </Button>
                    <Button
                        type="default"
                        icon={<SaveOutlined />}
                        onClick={handleSave}
                    >
                        保存
                    </Button>
                    <Button
                        type="primary"
                        icon={<SaveOutlined />}
                        onClick={handleSaveAndExit}
                    >
                        保存并退出
                    </Button>
                </Space>
            </div>

            <Form
                form={form}
                layout="vertical"
                initialValues={{
                    transport: 'tcp',
                    enabled: true,
                    tcp_port: 9001,
                    tcp_idle_timeout: 300,
                }}
            >
                <Card className="mb-4" bodyStyle={{ padding: '12px 16px' }}>
                    <div className="grid grid-cols-2 gap-3">
                        <Form.Item
                            label="协议编码"
                            name="code"
                            rules={[
                                { required: true, message: '请输入协议编码' },
                                { pattern: /^[a-z0-9_]+$/, message: '只允许小写字母、数字和下划线' },
                            ]}
                            tooltip="全局唯一标识"
                            className="mb-0"
                        >
                            <Input placeholder="dahua_fire_v104" disabled={!isCreate} />
                        </Form.Item>

                        <Form.Item
                            label="协议名称"
                            name="name"
                            rules={[{ required: true, message: '请输入协议名称' }]}
                            className="mb-0"
                        >
                            <Input placeholder="大华消防协议 v1.04" />
                        </Form.Item>

                        <Form.Item
                            label="传输方式"
                            name="transport"
                            rules={[{ required: true }]}
                            className="mb-0"
                        >
                            <Select onChange={(value) => setTransport(value)}>
                                <Select.Option value="tcp">TCP</Select.Option>
                                <Select.Option value="mqtt">MQTT</Select.Option>
                            </Select>
                        </Form.Item>

                        <Form.Item label="启用状态" name="enabled" valuePropName="checked" className="mb-0">
                            <Switch checkedChildren="启用" unCheckedChildren="禁用" />
                        </Form.Item>
                    </div>
                </Card>

                <Card className="mb-4" bodyStyle={{ padding: '12px 16px' }}>
                    {transport === 'tcp' ? (
                        <div className="grid grid-cols-2 gap-3">
                            <Form.Item
                                label="监听端口"
                                name="tcp_port"
                                rules={[{ required: true, message: '请输入端口号' }]}
                                className="mb-0"
                            >
                                <InputNumber min={1} max={65535} style={{ width: '100%' }} placeholder="9001" />
                            </Form.Item>

                            <Form.Item
                                label="空闲超时（秒）"
                                name="tcp_idle_timeout"
                                tooltip="连接空闲超过此时间将断开"
                                className="mb-0"
                            >
                                <InputNumber min={0} style={{ width: '100%' }} placeholder="300" />
                            </Form.Item>
                        </div>
                    ) : (
                        <div className="grid grid-cols-2 gap-3">
                            <Form.Item
                                label="订阅主题"
                                name="mqtt_subscribe"
                                rules={[{ required: true, message: '请输入订阅主题' }]}
                                className="mb-0"
                            >
                                <Input placeholder="device/+/up" />
                            </Form.Item>

                            <Form.Item label="QoS" name="mqtt_qos" className="mb-0">
                                <Select>
                                    <Select.Option value={0}>0 - 至多一次</Select.Option>
                                    <Select.Option value={1}>1 - 至少一次</Select.Option>
                                    <Select.Option value={2}>2 - 恰好一次</Select.Option>
                                </Select>
                            </Form.Item>
                        </div>
                    )}
                </Card>

                <Card className="mb-4" bodyStyle={{ padding: '12px 16px' }}>
                    <Form.Item name="frame" className="mb-0">
                        <FieldEditor />
                    </Form.Item>
                </Card>

                <Card bodyStyle={{ padding: '8px 16px' }}>
                    <Collapse
                        ghost
                        items={[
                            {
                                key: 'advanced',
                                label: <span className="text-base font-medium">高级配置</span>,
                                children: (
                                    <div className="pt-1">
                                        <div className="mb-2">
                                            <h4 className="text-sm font-medium mb-1 text-gray-600 dark:text-gray-400">字节替换规则</h4>
                                            <Form.Item name="byte_replace_rules" className="mb-0">
                                                <ByteReplaceEditor />
                                            </Form.Item>
                                        </div>

                                        <Divider className="my-2" />

                                        <div>
                                            <h4 className="text-sm font-medium mb-1 text-gray-600 dark:text-gray-400">其他配置</h4>
                                            <Form.Item
                                                label="Kafka Topic"
                                                name="kafka_topic"
                                                tooltip="留空则使用默认：iot.up.{code}"
                                                className="mb-0"
                                            >
                                                <Input placeholder="iot.up.custom_topic" />
                                            </Form.Item>
                                        </div>
                                    </div>
                                ),
                            },
                        ]}
                    />
                </Card>
            </Form>
        </div>
    );
};

export default ProtocolEdit;
