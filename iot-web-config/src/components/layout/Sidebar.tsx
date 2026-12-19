import React, { useEffect, useState } from 'react';
import { Layout, Menu } from 'antd';
import type { MenuProps } from 'antd';

import { useNavigate, useLocation, useMatches } from 'react-router-dom';

import { ItemType } from 'antd/lib/menu/interface';

import { usePermissionRoutes } from '@/hooks/use-permission-routes';
import { buildMenuItems, menuFilter } from '@/utils/tree';

const { Sider } = Layout;

interface SidebarProps {
    collapsed: boolean;
    onCollapse: (collapsed: boolean) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ collapsed, onCollapse }) => {
    const navigate = useNavigate();
    const location = useLocation();
    const matches = useMatches();
    const [selectedKeys, setSelectedKeys] = useState<string[]>(['']);
    const [openKeys, setOpenKeys] = useState<string[]>([]);
    const permissionRoutes = usePermissionRoutes();
    const [menuList, setMenuList] = useState<ItemType[] | undefined>([]);

    const handleMenuClick: MenuProps['onClick'] = ({ key }) => {
        navigate(key);
    };

    // 初始化展开的菜单项
    useEffect(() => {
        const openKey = matches
            .filter((match) => match.pathname !== '/')
            .map((match) => match.pathname);
        setOpenKeys(openKey);
        setSelectedKeys([location.pathname]);
    }, [location.pathname, collapsed, matches]);

    useEffect(() => {
        const menuRoutes = menuFilter(permissionRoutes);
        const menus = buildMenuItems(menuRoutes);
        setMenuList(menus);
    }, [permissionRoutes]);

    return (
        <Sider
            trigger={null}
            collapsible
            collapsed={collapsed}
            width={256}
            breakpoint="lg"
            collapsedWidth={80}
            className="bg-white dark:bg-black border-r border-gray-300 dark:border-gray-800 shadow-sm"
            theme="light"
            style={{
                overflow: 'auto',
                height: '100vh',
                position: 'sticky',
                left: 0,
                top: 0,
                bottom: 0,
            }}
        >
            {/* Logo区域 */}
            <div className="h-16 flex items-center justify-center border-b border-gray-300 dark:border-gray-800">
                {!collapsed && (
                    <div className="flex items-center px-4">
                        <div className="text-2xl mr-2">🔧</div>
                        <span className="text-base font-semibold text-gray-800 dark:text-gray-200 truncate">
                            IoT 配置
                        </span>
                    </div>
                )}
                {collapsed && <div className="text-2xl">🔧</div>}
            </div>

            {/* 菜单区域 */}
            <Menu
                mode="inline"
                selectedKeys={selectedKeys}
                openKeys={openKeys}
                onOpenChange={setOpenKeys}
                defaultSelectedKeys={['/dashboard/dashboard-console']}
                onClick={handleMenuClick}
                className="border-none bg-transparent"
                theme="light"
                items={menuList}
            />
        </Sider>
    );
};

export default Sidebar;
