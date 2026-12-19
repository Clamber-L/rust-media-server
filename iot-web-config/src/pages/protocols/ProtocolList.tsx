import { useNavigate } from 'react-router-dom';
import { Button, Table, Space, Tag, Popconfirm, message } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';

interface Protocol {
    id: number;
    code: string;
    name: string;
    transport: 'tcp' | 'mqtt';
    enabled: boolean;
    updated_at: string;
}

const ProtocolList = () => {
    const navigate = useNavigate();

    // 临时 mock 数据，后续接入真实 API
    const mockData: Protocol[] = [
        {
            id: 1,
            code: 'dahua_fire_v104',
            name: '大华消防协议 v1.04',
            transport: 'tcp',
            enabled: true,
            updated_at: '2026-12-19 10:00:00',
        },
    ];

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
            title: '传输方式',
            dataIndex: 'transport',
            width: 100,
            render: (transport: string) => (
                <Tag color={transport === 'tcp' ? 'blue' : 'green'}>
                    {transport.toUpperCase()}
                </Tag>
            ),
        },
        {
            title: '状态',
            dataIndex: 'enabled',
            width: 100,
            render: (enabled: boolean) => (
                <Tag color={enabled ? 'success' : 'default'}>
                    {enabled ? '已启用' : '已禁用'}
                </Tag>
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
            width: 200,
            fixed: 'right',
            render: (_, record) => (
                <Space>
                    <Button
                        type="link"
                        size="small"
                        icon={<EditOutlined />}
                        onClick={() => navigate(`/protocols/edit/${record.id}`)}
                    >
                        <span className="hidden sm:inline">编辑</span>
                    </Button>
                    <Popconfirm
                        title="确定删除此协议？"
                        onConfirm={() => {
                            message.success('删除成功');
                        }}
                    >
                        <Button
                            type="link"
                            danger
                            size="small"
                            icon={<DeleteOutlined />}
                        >
                            <span className="hidden sm:inline">删除</span>
                        </Button>
                    </Popconfirm>
                </Space>
            ),
        },
    ];

    return (
        <div className="w-full">
            <div className="mb-4">
                <Button
                    type="primary"
                    icon={<PlusOutlined />}
                    onClick={() => navigate('/protocols/create')}
                >
                    <span className="hidden sm:inline">新建协议</span>
                </Button>
            </div>
            <div className="bg-white dark:bg-gray-800 rounded-lg overflow-hidden">
                <Table
                    columns={columns}
                    dataSource={mockData}
                    rowKey="id"
                    scroll={{ x: 800 }}
                    pagination={{
                        pageSize: 20,
                        showSizeChanger: true,
                        showTotal: (total) => `共 ${total} 条`,
                        responsive: true,
                    }}
                />
            </div>
        </div>
    );
};

export default ProtocolList;
