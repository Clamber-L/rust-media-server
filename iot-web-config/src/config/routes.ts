/**
 * IoT 协议配置管理系统路由常量
 */

/** 路由路径常量 */
export const ROUTES = {
    // 认证相关
    LOGIN: '/login',

    // 主要布局
    LAYOUT: '/',

    // 工作台
    DASHBOARD: '/dashboard',

    // 协议管理
    PROTOCOLS: '/protocols',
    PROTOCOL_LIST: '/protocols/list',
    PROTOCOL_EDIT: '/protocols/edit/:id?',
    PROTOCOL_CREATE: '/protocols/create',

    // 调试工具
    DEBUG: '/debug',
    DEBUG_DECODE: '/debug/decode',
    DEBUG_ENCODE: '/debug/encode',

    // 监控（可选）
    MONITOR: '/monitor',
    MONITOR_DEVICES: '/monitor/devices',
    MONITOR_MESSAGES: '/monitor/messages',

    // 异常页面
    EXCEPTION_403: '/403',
    EXCEPTION_404: '/404',
    EXCEPTION_500: '/500',
} as const;

/** 菜单配置类型 */
export interface MenuConfig {
    id: string;
    name: string;
    path: string;
    icon?: string;
    children?: MenuConfig[];
    meta?: {
        title: string;
        icon?: string;
        keepAlive?: boolean;
        roles?: string[];
        hideInMenu?: boolean;
        hideInTab?: boolean;
    };
}

/** 菜单配置数据 */
export const MENU_CONFIG: MenuConfig[] = [
    {
        id: 'protocols',
        name: 'Protocols',
        path: ROUTES.PROTOCOLS,
        icon: 'ApiOutlined',
        meta: {
            title: '协议管理',
            icon: 'ApiOutlined',
        },
        children: [
            {
                id: 'protocol-list',
                name: 'List',
                path: ROUTES.PROTOCOL_LIST,
                meta: {
                    title: '协议列表',
                    keepAlive: true,
                },
            },
            {
                id: 'protocol-create',
                name: 'Create',
                path: ROUTES.PROTOCOL_CREATE,
                meta: {
                    title: '新建协议',
                },
            },
        ],
    },
    {
        id: 'debug',
        name: 'Debug',
        path: ROUTES.DEBUG,
        icon: 'BugOutlined',
        meta: {
            title: '调试工具',
            icon: 'BugOutlined',
        },
        children: [
            {
                id: 'debug-decode',
                name: 'Decode',
                path: ROUTES.DEBUG_DECODE,
                meta: {
                    title: '解码测试',
                },
            },
            {
                id: 'debug-encode',
                name: 'Encode',
                path: ROUTES.DEBUG_ENCODE,
                meta: {
                    title: '编码测试',
                },
            },
        ],
    },
];

/** 路由类型定义 */
export type RouteKey = keyof typeof ROUTES;
