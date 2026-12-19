import React, { useCallback, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Spin } from 'antd';

import { useRouter } from '@/hooks/use-router';
import { useAuth } from '@/stores/authStore';

type Props = {
    children: React.ReactNode;
};

const AuthGuard = ({ children }: Props) => {
    const router = useRouter();
    const location = useLocation();
    const { accessToken, isLogin } = useAuth();
    const [checking, setChecking] = useState(true);

    const check = useCallback(() => {
        // 检查登录状态和token
        if (!isLogin || !accessToken) {
            // 避免在登录页重复重定向
            if (location.pathname !== '/login') {
                router.replace('/login');
            }
        }
        setChecking(false);
    }, [router, accessToken, isLogin, location.pathname]);

    useEffect(() => {
        check();
    }, [check]);

    // 正在检查登录状态
    if (checking) {
        return (
            <div className="flex items-center justify-center h-screen">
                <Spin size="large" />
            </div>
        );
    }

    // 如果未登录，不渲染子组件
    if (!isLogin || !accessToken) {
        return null;
    }

    return <>{children}</>;
};

export default AuthGuard;
