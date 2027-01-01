import { useNavigate } from 'react-router-dom';
import { Button, Table, Space, Tag, Popconfirm, message, Input, Select, Switch } from 'antd';
import {
    PlusOutlined,
    EditOutlined,
    DeleteOutlined,
    SearchOutlined,
    ReloadOutlined,
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { useState, useEffect } from 'react';

import { protocolApi } from '@/api/protocolApi';
import type { Protocol } from '@/api/protocolApi';

const ProtocolList = () => {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(false);
    const [data, setData] = useState<Protocol[]>([]);
    const [total, setTotal] = useState(0);
    const [page, setPage] = useState(1);

    const [pageSize, setPageSize] = useState(20);
    const [keyword, setKeyword] = useState('');
    const [transType, setTransType] = useState<string | undefined>();
    const [enabledFilter, setEnabledFilter] = useState<boolean | undefined>();

    // 加载协议列表
    const loadProtocols = async () => {
        setLoading(true);
        try {
            const response = await protocolApi.list({
                page,
                page_size: pageSize,
                keyword: keyword || undefined,
                trans_type: transType,
                enabled: enabledFilter,
            });
            setData(response.data);
            setTotal(response.total);
        } catch (error: any) {
            await message.error(`加载协议列表失败: ${error.message || '未知错误'}`);
        } finally {
            setLoading(false);
        }
    };

    // 初始加载
    useEffect(() => {
        loadProtocols().then();
    }, [page, pageSize, transType, enabledFilter]);

    // 搜索
    const handleSearch = () => {
        setPage(1);
        loadProtocols().then();
    };

    // 删除协议
    const handleDelete = async (id: number) => {
        try {
            await protocolApi.delete(id);
            await message.success('删除成功');
            await loadProtocols();
        } catch (error: any) {
            await message.error(`删除失败: ${error.message || '未知错误'}`);
        }
    };

    // 切换启用状态
    const handleToggleEnabled = async (id: number, enabled: boolean) => {
        try {
            await protocolApi.toggleEnabled(id, enabled);
            await message.success(enabled ? '已启用' : '已禁用');
            await loadProtocols();
        } catch (error: any) {
            await message.error(`操作失败: ${error.message || '未知错误'}`);
        }
    };

    const columns: ColumnsType<Protocol> = [
        {
            title: 'ID',
            dataIndex: 'id',
            width: 80,
            fixed: 'left',
        },
        {
            title: '协议编码',
            dataIndex: 'code',
            width: 200,
            ellipsis: true,
        },
        {
            title: '协议名称',
            dataIndex: 'name',
            ellipsis: true,
        },
        {
            title: '端口号',
            dataIndex: 'transport',
            width: 100,
            render: (port: number) => <span>{port}</span>,
        },
        {
            title: '传输类型',
            dataIndex: 'trans_type',
            width: 100,
            render: (transType: string) => {
                const colorMap: Record<string, string> = {
                    tcp: 'blue',
                    udp: 'cyan',
                    mqtt: 'green',
                };
                return (
                    <Tag color={colorMap[transType] || 'default'}>
                        {transType.toUpperCase()}
                    </Tag>
                );
            },
        },
        {
            title: '状态',
            dataIndex: 'enabled',
            width: 120,
            render: (enabled: boolean, record) => (
                <Switch
                    checked={enabled}
                    checkedChildren="启用"
                    unCheckedChildren="禁用"
                    onChange={(checked) => handleToggleEnabled(record.id, checked)}
                />
            ),
        },
        {
            title: '更新时间',
            dataIndex: 'updated_at',
            width: 180,
            responsive: ['md'],
        },
        {
            title: '操作',
            key: 'action',
            width: 150,
            fixed: 'right',
            render: (_, record) => (
                <Space>
                    <Button
                        type="link"
                        size="small"
                        icon={<EditOutlined />}
                        onClick={() => navigate(`/protocols/protocols-edit/${record.id}`)}
                    >
                        编辑
                    </Button>
                    <Popconfirm
                        title="确定删除此协议？"
                        description="删除后无法恢复，请谨慎操作"
                        onConfirm={() => handleDelete(record.id)}
                    >
                        <Button type="link" danger size="small" icon={<DeleteOutlined />}>
                            删除
                        </Button>
                    </Popconfirm>
                </Space>
            ),
        },
    ];

    return (
        <div className="w-full">
            {/* 搜索栏 */}
            <div className="mb-4 flex flex-wrap gap-2">
                <Input
                    placeholder="搜索协议编码或名称"
                    prefix={<SearchOutlined />}
                    value={keyword}
                    onChange={(e) => setKeyword(e.target.value)}
                    onPressEnter={handleSearch}
                    style={{ width: 300 }}
                    allowClear
                />
                <Select
                    placeholder="传输类型"
                    value={transType}
                    onChange={setTransType}
                    style={{ width: 120 }}
                    allowClear
                >
                    <Select.Option value="tcp">TCP</Select.Option>
                    <Select.Option value="udp">UDP</Select.Option>
                    <Select.Option value="mqtt">MQTT</Select.Option>
                </Select>
                <Select
                    placeholder="状态"
                    value={enabledFilter}
                    onChange={setEnabledFilter}
                    style={{ width: 120 }}
                    allowClear
                >
                    <Select.Option value>已启用</Select.Option>
                    <Select.Option value={false}>已禁用</Select.Option>
                </Select>
                <Button icon={<SearchOutlined />} onClick={handleSearch} type="primary">
                    搜索
                </Button>
                <Button icon={<ReloadOutlined />} onClick={loadProtocols}>
                    刷新
                </Button>
                <div className="flex-1" />
                <Button
                    type="primary"
                    icon={<PlusOutlined />}
                    onClick={() => navigate('/protocols/protocols-create')}
                >
                    新建协议
                </Button>
            </div>

            {/* 表格 */}
            <div className="bg-white dark:bg-gray-800 rounded-lg overflow-hidden">
                <Table
                    columns={columns}
                    dataSource={data}
                    rowKey="id"
                    loading={loading}
                    scroll={{ x: 800 }}
                    pagination={{
                        current: page,
                        pageSize,
                        total,
                        showSizeChanger: true,
                        showQuickJumper: true,
                        showTotal: (total) => `共 ${total} 条`,
                        onChange: (page, pageSize) => {
                            setPage(page);
                            setPageSize(pageSize);
                        },
                        responsive: true,
                    }}
                />
            </div>
        </div>
    );
};

export default ProtocolList;
