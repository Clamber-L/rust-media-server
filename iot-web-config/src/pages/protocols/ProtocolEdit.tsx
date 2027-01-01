import { useParams, useNavigate } from 'react-router-dom';
import {
    Card,
    Button,
    Space,
    message,
    Form,
    Input,
    Select,
    Switch,
    InputNumber,
    Collapse,
    Spin,
} from 'antd';
import { SaveOutlined, DownloadOutlined, UploadOutlined } from '@ant-design/icons';
import { useState, useEffect } from 'react';

import FieldEditor from '@/components/protocol/field-editor';
import ByteReplaceEditor from '@/components/protocol/ByteReplaceEditor';
import { protocolApi } from '@/api/protocolApi';

interface ByteReplaceRule {
    from: string;
    to: string;
    description?: string;
}

const ProtocolEdit = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const isCreate = !id;
    const [form] = Form.useForm();
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);

    // 加载协议数据
    useEffect(() => {
        if (!isCreate && id) {
            loadProtocol(parseInt(id, 10)).then();
        }
    }, [id, isCreate]);

    const loadProtocol = async (protocolId: number) => {
        setLoading(true);
        try {
            const protocol = await protocolApi.get(protocolId);

            // 将 rules 字符串数组转换为 ByteReplaceRule 数组
            let byteReplaceRules: ByteReplaceRule[] = [];
            if (protocol.definition.rules) {
                byteReplaceRules = protocol.definition.rules.map((rule) => {
                    // 格式: "7D5E->7E" 或 "7D5E->7E:反转义"
                    const parts = rule.split(':');
                    const replaceStr = parts[0];
                    const description = parts[1] || '';

                    const [from, to] = replaceStr.split('->');
                    return {
                        from: from?.trim() || '',
                        to: to?.trim() || '',
                        description: description.trim(),
                    };
                }).filter(rule => rule.from && rule.to); // 过滤无效规则
            }

            // 设置表单值
            form.setFieldsValue({
                code: protocol.code,
                name: protocol.name,
                transport: protocol.transport,
                trans_type: protocol.trans_type,
                enabled: protocol.enabled,
                frame: protocol.definition.frame,
                checksum: protocol.definition.checksum,
                kafka_topic: protocol.definition.kafka_topic,
                rules: byteReplaceRules, // 使用转换后的格式
                // 将 replies 对象转换为 JSON 字符串
                replies: protocol.definition.replies
                    ? JSON.stringify(protocol.definition.replies, null, 2)
                    : '',
            });
        } catch (error: any) {
            await message.error(`加载协议失败: ${error.message || '未知错误'}`);
        } finally {
            setLoading(false);
        }
    };

    const handleSave = async () => {
        try {
            setSaving(true);
            const values = await form.validateFields();

            // 处理 rules：将 ByteReplaceRule 数组转换为字符串数组
            let rules: string[] = [];
            if (values.rules && Array.isArray(values.rules)) {
                rules = values.rules.map((rule: ByteReplaceRule) => {
                    // 格式: "7D5E->7E" 或 "7D5E->7E:反转义"
                    let ruleStr = `${rule.from}->${rule.to}`;
                    if (rule.description) {
                        ruleStr += `:${rule.description}`;
                    }
                    return ruleStr;
                });
            }

            // 处理 replies：将 JSON 字符串转换为对象
            let replies: Record<string, any> = {};
            if (values.replies && typeof values.replies === 'string') {
                try {
                    replies = JSON.parse(values.replies);
                } catch (e) {
                    await message.error('回复消息定义 JSON 格式错误');
                    return;
                }
            }

            // 构造协议数据
            const protocolData = {
                code: values.code,
                name: values.name,
                transport: values.transport,
                trans_type: values.trans_type,
                enabled: values.enabled,
                definition: {
                    frame: values.frame || [],
                    checksum: values.checksum?.algo ? values.checksum : undefined,
                    kafka_topic: values.kafka_topic,
                    rules: rules.length > 0 ? rules : undefined,
                    replies: Object.keys(replies).length > 0 ? replies : undefined,
                },
            };

            if (isCreate) {
                await protocolApi.create(protocolData);
                await message.success('创建成功');
            } else {
                await protocolApi.update(parseInt(id!, 10), protocolData);
                await message.success('保存成功');
            }
        } catch (error: any) {
            if (error.errorFields) {
                await message.error('请检查表单内容');
            } else {
                await message.error(`保存失败: ${error.message || '未知错误'}`);
            }
        } finally {
            setSaving(false);
        }
    };

    const handleSaveAndExit = async () => {
        await handleSave();
        navigate('/protocols/protocols-list');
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
            {loading ? (
                <div className="flex items-center justify-center py-20">
                    <Spin size="large" tip="加载中..." />
                </div>
            ) : (
                <>
                    {/* 顶部操作栏 */}
                    <div className="flex items-center justify-end mb-4">
                        <Space>
                            <Button icon={<UploadOutlined />} onClick={handleImport}>
                                导入 JSON
                            </Button>
                            <Button icon={<DownloadOutlined />} onClick={handleExport}>
                                导出 JSON
                            </Button>
                            <Button
                                type="default"
                                icon={<SaveOutlined />}
                                onClick={handleSave}
                                loading={saving}
                            >
                                保存
                            </Button>
                            <Button
                                type="primary"
                                icon={<SaveOutlined />}
                                onClick={handleSaveAndExit}
                                loading={saving}
                            >
                                保存并退出
                            </Button>
                        </Space>
                    </div>

                    <Form
                        form={form}
                        layout="vertical"
                        initialValues={{
                            transport: 9001,
                            trans_type: 'tcp',
                            enabled: true,
                        }}
                    >
                        <Card className="mb-4" style={{ padding: '12px 16px' }}>
                            <div className="grid grid-cols-2 gap-3">
                                <Form.Item
                                    label="协议编码"
                                    name="code"
                                    rules={[
                                        { required: true, message: '请输入协议编码' },
                                        {
                                            pattern: /^[a-z0-9_]+$/,
                                            message: '只允许小写字母、数字和下划线',
                                        },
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
                                    label="传输端口"
                                    name="transport"
                                    rules={[{ required: true, message: '请输入端口号' }]}
                                    className="mb-0"
                                >
                                    <InputNumber
                                        min={1}
                                        max={65535}
                                        style={{ width: '100%' }}
                                        placeholder="9001"
                                    />
                                </Form.Item>

                                <Form.Item
                                    label="传输类型"
                                    name="trans_type"
                                    rules={[{ required: true, message: '请选择传输类型' }]}
                                    className="mb-0"
                                >
                                    <Select>
                                        <Select.Option value="tcp">TCP</Select.Option>
                                        <Select.Option value="udp">UDP</Select.Option>
                                        <Select.Option value="mqtt">MQTT</Select.Option>
                                    </Select>
                                </Form.Item>

                                <Form.Item
                                    label="启用状态"
                                    name="enabled"
                                    valuePropName="checked"
                                    className="mb-0"
                                >
                                    <Switch checkedChildren="启用" unCheckedChildren="禁用" />
                                </Form.Item>
                            </div>
                        </Card>

                        <Card className="mb-4" style={{ padding: '12px 16px' }}>
                            <Form.Item name="frame" className="mb-0">
                                <FieldEditor />
                            </Form.Item>
                        </Card>

                        <Card style={{ padding: '8px 16px' }}>
                            <Collapse
                                ghost
                                items={[
                                    {
                                        key: 'advanced',
                                        label: (
                                            <span className="text-base font-medium">高级配置</span>
                                        ),
                                        children: (
                                            <div className="pt-1 space-y-4">
                                                {/* 校验和配置 */}
                                                <div>
                                                    <h4 className="text-sm font-medium mb-2 text-gray-600 dark:text-gray-400">
                                                        校验和配置
                                                    </h4>
                                                    <Form.Item
                                                        label="校验算法"
                                                        name={['checksum', 'algo']}
                                                        tooltip="选择校验和算法，留空表示不使用校验"
                                                        className="mb-0"
                                                    >
                                                        <Select
                                                            placeholder="选择算法"
                                                            allowClear
                                                        >
                                                            <Select.Option value="xor">
                                                                XOR
                                                            </Select.Option>
                                                            <Select.Option value="sum">
                                                                SUM
                                                            </Select.Option>
                                                            <Select.Option value="crc16">
                                                                CRC16
                                                            </Select.Option>
                                                        </Select>
                                                    </Form.Item>
                                                </div>

                                                {/* Kafka 主题 */}
                                                <div>
                                                    <h4 className="text-sm font-medium mb-2 text-gray-600 dark:text-gray-400">
                                                        Kafka 配置
                                                    </h4>
                                                    <Form.Item
                                                        label="Kafka Topic"
                                                        name="kafka_topic"
                                                        tooltip="留空则使用默认：iot.up.{code}"
                                                        className="mb-0"
                                                    >
                                                        <Input placeholder="iot.up.custom_topic" />
                                                    </Form.Item>
                                                </div>

                                                {/* 字节替换规则 */}
                                                <div>
                                                    <h4 className="text-sm font-medium mb-2 text-gray-600 dark:text-gray-400">
                                                        字节替换规则
                                                    </h4>
                                                    <Form.Item
                                                        name="rules"
                                                        tooltip="用于协议转义处理，例如 7D5E -> 7E"
                                                        className="mb-0"
                                                    >
                                                        <ByteReplaceEditor />
                                                    </Form.Item>
                                                </div>

                                                {/* 回复消息定义 */}
                                                <div>
                                                    <h4 className="text-sm font-medium mb-2 text-gray-600 dark:text-gray-400">
                                                        回复消息定义
                                                    </h4>
                                                    <Form.Item
                                                        name="replies"
                                                        tooltip="JSON 格式的回复消息定义"
                                                        className="mb-0"
                                                    >
                                                        <Input.TextArea
                                                            rows={4}
                                                            placeholder='{"ack": {...}, "nack": {...}}'
                                                        />
                                                    </Form.Item>
                                                </div>
                                            </div>
                                        ),
                                    },
                                ]}
                            />
                        </Card>
                    </Form>
                </>
            )}
        </div>
    );
};

export default ProtocolEdit;
