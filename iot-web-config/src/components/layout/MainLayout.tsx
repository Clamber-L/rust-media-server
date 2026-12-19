import React, { useState, useEffect } from 'react';
import { Layout } from 'antd';
import { Outlet } from 'react-router-dom';

import { Breadcrumb, Sidebar } from '@/components';

import { AppHeader } from '../index';

const { Content } = Layout;

const MainLayout: React.FC = () => {
    const [collapsed, setCollapsed] = useState(false);

    // 响应式：小屏幕自动收起侧边栏
    useEffect(() => {
        const handleResize = () => {
            if (window.innerWidth < 768) {
                setCollapsed(true);
            }
        };

        handleResize();
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    return (
        <Layout className="min-h-screen">
            <Sidebar collapsed={collapsed} onCollapse={setCollapsed} />
            <Layout>
                <AppHeader collapsed={collapsed} onCollapse={setCollapsed} />
                {/* 面包屑导航 */}
                <Breadcrumb />
                <Content className="bg-gray-100 dark:bg-gray-900 transition-colors">
                    <div className="p-3 sm:p-4 md:p-6">
                        <Outlet />
                    </div>
                </Content>
            </Layout>
        </Layout>
    );
};

export default MainLayout;
