import { Card, Row, Col, Statistic, Table } from 'antd';
import {
    RocketOutlined,
    ApiOutlined,
    CloudServerOutlined,
    CheckCircleOutlined,
} from '@ant-design/icons';

const Dashboard = () => {
    // Mock 数据
    const stats = [
        {
            title: '协议总数',
            value: 12,
            icon: <ApiOutlined className="text-2xl text-blue-500" />,
            suffix: '个',
        },
        {
            title: '已启用',
            value: 8,
            icon: <CheckCircleOutlined className="text-2xl text-green-500" />,
            suffix: '个',
        },
        {
            title: '设备连接数',
            value: 1234,
            icon: <CloudServerOutlined className="text-2xl text-purple-500" />,
            suffix: '台',
        },
        {
            title: '今日消息量',
            value: 45678,
            icon: <RocketOutlined className="text-2xl text-orange-500" />,
            suffix: '条',
        },
    ];

    // 最近活动协议
    const recentProtocols = [
        {
            key: '1',
            name: '大华消防协议 v1.04',
            code: 'dahua_fire_v104',
            transport: 'TCP',
            status: '已启用',
            updateTime: '2026-12-19 10:00:00',
        },
        {
            key: '2',
            name: '海康威视协议 v2.0',
            code: 'hikvision_v20',
            transport: 'MQTT',
            status: '已启用',
            updateTime: '2026-12-18 15:30:00',
        },
        {
            key: '3',
            name: '通用温湿度传感器',
            code: 'generic_temp_humi',
            transport: 'TCP',
            status: '已禁用',
            updateTime: '2026-12-17 09:20:00',
        },
    ];

    const columns = [
        {
            title: '协议名称',
            dataIndex: 'name',
            key: 'name',
        },
        {
            title: '协议编码',
            dataIndex: 'code',
            key: 'code',
        },
        {
            title: '传输方式',
            dataIndex: 'transport',
            key: 'transport',
        },
        {
            title: '状态',
            dataIndex: 'status',
            key: 'status',
            render: (status: string) => (
                <span className={status === '已启用' ? 'text-green-600' : 'text-gray-400'}>
                    {status}
                </span>
            ),
        },
        {
            title: '更新时间',
            dataIndex: 'updateTime',
            key: 'updateTime',
        },
    ];

    return (
        <div className="p-6">
            <h1 className="text-2xl font-semibold mb-6">工作台</h1>

            {/* 统计卡片 */}
            <Row gutter={[16, 16]} className="mb-6">
                {stats.map((stat, index) => (
                    <Col xs={24} sm={12} lg={6} key={index}>
                        <Card>
                            <div className="flex items-center justify-between">
                                <div>
                                    <div className="text-gray-500 text-sm mb-1">{stat.title}</div>
                                    <Statistic
                                        value={stat.value}
                                        suffix={stat.suffix}
                                        valueStyle={{ fontSize: '24px', fontWeight: 600 }}
                                    />
                                </div>
                                <div>{stat.icon}</div>
                            </div>
                        </Card>
                    </Col>
                ))}
            </Row>

            {/* 最近更新的协议 */}
            <Card title="最近更新的协议" className="mb-6">
                <Table
                    columns={columns}
                    dataSource={recentProtocols}
                    pagination={false}
                    size="small"
                />
            </Card>

            {/* 快速操作 */}
            <Row gutter={[16, 16]}>
                <Col xs={24} md={12}>
                    <Card title="快速开始" className="h-full">
                        <div className="space-y-3">
                            <a
                                href="#/protocols/create"
                                className="block p-3 bg-blue-50 dark:bg-blue-900/20 rounded hover:bg-blue-100 dark:hover:bg-blue-900/30 transition-colors"
                            >
                                <div className="font-medium text-blue-600 dark:text-blue-400">
                                    创建新协议
                                </div>
                                <div className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                                    配置物联网设备通信协议
                                </div>
                            </a>
                            <a
                                href="#/protocols/list"
                                className="block p-3 bg-green-50 dark:bg-green-900/20 rounded hover:bg-green-100 dark:hover:bg-green-900/30 transition-colors"
                            >
                                <div className="font-medium text-green-600 dark:text-green-400">
                                    协议列表
                                </div>
                                <div className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                                    查看和管理所有协议
                                </div>
                            </a>
                        </div>
                    </Card>
                </Col>

                <Col xs={24} md={12}>
                    <Card title="系统信息" className="h-full">
                        <div className="space-y-2 text-sm">
                            <div className="flex justify-between">
                                <span className="text-gray-500">系统版本</span>
                                <span className="font-medium">v1.0.0</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-gray-500">运行时间</span>
                                <span className="font-medium">3天 12小时</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-gray-500">数据库状态</span>
                                <span className="font-medium text-green-600">正常</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-gray-500">Kafka 状态</span>
                                <span className="font-medium text-green-600">正常</span>
                            </div>
                        </div>
                    </Card>
                </Col>
            </Row>
        </div>
    );
};

export default Dashboard;
