/**
 * IoT 协议配置系统的动态路由数据
 */
export const mockRoutes = [
    {
        id: 'layout',
        path: '/',
        component: 'MainLayout',
        name: 'Layout',
        enabled: true,
        createTime: '2026-12-19T00:00:00Z',
        updateTime: '2026-12-19T00:00:00Z',
        meta: {
            title: '主布局',
            requireAuth: true,
            redirect: '/protocols/list',
        },
        children: [
            {
                id: 'protocols',
                path: '/protocols',
                component: 'ProtocolList',
                name: 'Protocols',
                enabled: true,
                createTime: '2026-12-19T00:00:00Z',
                updateTime: '2026-12-19T00:00:00Z',
                meta: {
                    title: '协议管理',
                    icon: 'ApiOutlined',
                    requireAuth: true,
                    redirect: '/protocols/list',
                },
                children: [
                    {
                        id: 'protocol-list',
                        path: '/protocols/list',
                        component: 'ProtocolList',
                        name: 'ProtocolList',
                        enabled: true,
                        createTime: '2026-12-19T00:00:00Z',
                        updateTime: '2026-12-19T00:00:00Z',
                        meta: {
                            title: '协议列表',
                            keepAlive: true,
                            requireAuth: true,
                        },
                    },
                    {
                        id: 'protocol-create',
                        path: '/protocols/create',
                        component: 'ProtocolEdit',
                        name: 'ProtocolCreate',
                        enabled: true,
                        createTime: '2026-12-19T00:00:00Z',
                        updateTime: '2026-12-19T00:00:00Z',
                        meta: {
                            title: '新建协议',
                            requireAuth: true,
                        },
                    },
                    {
                        id: 'protocol-edit',
                        path: '/protocols/edit/:id',
                        component: 'ProtocolEdit',
                        name: 'ProtocolEdit',
                        enabled: true,
                        createTime: '2026-12-19T00:00:00Z',
                        updateTime: '2026-12-19T00:00:00Z',
                        meta: {
                            title: '编辑协议',
                            requireAuth: true,
                        },
                    },
                ],
            },
            {
                id: 'debug',
                path: '/debug',
                component: 'DebugDecode',
                name: 'Debug',
                enabled: true,
                createTime: '2026-12-19T00:00:00Z',
                updateTime: '2026-12-19T00:00:00Z',
                meta: {
                    title: '调试工具',
                    icon: 'BugOutlined',
                    requireAuth: true,
                    redirect: '/debug/decode',
                },
                children: [
                    {
                        id: 'debug-decode',
                        path: '/debug/decode',
                        component: 'DebugDecode',
                        name: 'DebugDecode',
                        enabled: true,
                        createTime: '2026-12-19T00:00:00Z',
                        updateTime: '2026-12-19T00:00:00Z',
                        meta: {
                            title: '解码测试',
                            requireAuth: true,
                        },
                    },
                    {
                        id: 'debug-encode',
                        path: '/debug/encode',
                        component: 'DebugEncode',
                        name: 'DebugEncode',
                        enabled: true,
                        createTime: '2026-12-19T00:00:00Z',
                        updateTime: '2026-12-19T00:00:00Z',
                        meta: {
                            title: '编码测试',
                            requireAuth: true,
                        },
                    },
                ],
            },
        ],
    },
];
