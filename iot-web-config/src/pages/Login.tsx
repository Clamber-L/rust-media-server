import React, { useState, useEffect } from 'react';
import { Form, Input, Button, Select, Checkbox, Dropdown, MenuProps, App } from 'antd';
import { GlobalOutlined, BulbOutlined } from '@ant-design/icons';

import { useAuth } from '@/stores/authStore';
import { useTheme } from '@/providers/ThemeProvider';
import { HOMEPAGE } from '@/router';
import { authApi } from '@/api/authApi';
import DragVerify from '@/components/dragVerify/DragVerify';
import { useRouter } from '@/hooks';

const { Option } = Select;

interface LoginFormData {
    account: string;
    username: string;
    password: string;
    rememberPassword: boolean;
}

interface Account {
    key: string;
    label: string;
    userName: string;
    password: string;
    roles: string[];
}

// 左侧视图组件
const LoginLeftView: React.FC = () => {
    return (
        <div className="hidden lg:block relative box-border w-full lg:w-[65vw] h-full p-4 overflow-hidden bg-gradient-to-br from-blue-100 to-blue-200 dark:from-gray-800 dark:to-gray-900">
            <div className="relative z-50 flex items-center">
                <div className="text-3xl lg:text-5xl mr-2">🔧</div>
                <h1 className="ml-2 text-base lg:text-xl font-normal text-gray-800 dark:text-gray-200">
                    IoT 协议配置
                </h1>
            </div>

            <div
                className="absolute inset-0 z-10 w-2/5 mx-auto animate-pulse"
                style={{ bottom: '10.5%' }}
            >
                <div className="flex flex-col items-center justify-center h-full">
                    <div className="text-6xl lg:text-8xl mb-5 animate-bounce">📡</div>
                    <div className="flex gap-3 lg:gap-5">
                        <div className="text-2xl lg:text-3xl animate-pulse" style={{ animationDelay: '0s' }}>
                            🔌
                        </div>
                        <div className="text-2xl lg:text-3xl animate-pulse" style={{ animationDelay: '0.5s' }}>
                            🌐
                        </div>
                        <div className="text-2xl lg:text-3xl animate-pulse" style={{ animationDelay: '1s' }}>
                            ⚡
                        </div>
                    </div>
                </div>
            </div>

            <div className="absolute bottom-10 lg:bottom-20 w-full text-center px-4">
                <h1 className="text-lg lg:text-2xl font-normal text-gray-800 dark:text-gray-200">
                    物联网设备协议配置管理
                </h1>
                <p className="mt-2 lg:mt-3 text-xs lg:text-sm text-gray-600 dark:text-gray-400">
                    可视化配置、实时调试、多协议支持
                </p>
            </div>

            {/* 几何装饰元素 */}
            <div className="absolute top-[20%] left-[10%] w-10 h-10 lg:w-15 lg:h-15 border-2 border-gray-500 dark:border-gray-400 rounded-full opacity-30" />
            <div className="absolute top-[15%] right-[20%] w-8 h-8 lg:w-10 lg:h-10 bg-green-500 dark:bg-green-400 transform rotate-45 opacity-30" />
            <div className="absolute bottom-[30%] left-[15%] w-6 h-6 lg:w-8 lg:h-8 bg-orange-400 dark:bg-orange-500 rounded-full opacity-30" />
            <div className="absolute bottom-[20%] right-[15%] w-10 h-10 lg:w-12 lg:h-12 bg-purple-600 dark:bg-purple-500 rounded-lg opacity-30" />
        </div>
    );
};

const Login: React.FC = () => {
    const [loading, setLoading] = useState(false);
    const { setState } = useAuth();
    const { toggleTheme } = useTheme();
    const [isPassing, setIsPassing] = useState(false);
    const [isClickPass, setIsClickPass] = useState(false);
    const [form] = Form.useForm<LoginFormData>();
    const router = useRouter();
    const { message, notification } = App.useApp();

    // 预设账号配置
    const accounts: Account[] = [
        {
            key: 'admin',
            label: '管理员',
            userName: 'admin',
            password: '123456',
            roles: ['R_ADMIN'],
        },
        {
            key: 'user',
            label: '普通用户',
            userName: 'user',
            password: '123456',
            roles: ['R_USER'],
        },
    ];

    // 语言选项
    const languageOptions = [
        { value: 'zh-CN', label: '简体中文' },
        { value: 'en-US', label: 'English' },
    ];

    const [currentLanguage, setCurrentLanguage] = useState('zh-CN');

    // 初始化表单
    useEffect(() => {
        handleAccountChange('admin');
    }, []);

    // 设置账号信息
    const handleAccountChange = (accountKey: string) => {
        const selectedAccount = accounts.find((account) => account.key === accountKey);
        if (selectedAccount) {
            form.setFieldsValue({
                username: selectedAccount.userName,
                password: selectedAccount.password,
            });
        }
    };

    // 登录处理
    const handleLogin = async (values: LoginFormData) => {
        try {
            // 验证拖拽
            if (!isPassing) {
                setIsClickPass(true);
                return;
            }

            setLoading(true);

            try {
                const response = await authApi.login({
                    username: values.username,
                    password: values.password,
                    rememberPassword: values.rememberPassword,
                });

                setState({
                    isLogin: true,
                    accessToken: response.token,
                    refreshToken: response.refreshToken || '',
                    userInfo: response.userInfo,
                    loading: false,
                });
            } catch (error) {
                setLoading(false);
                message.error('登录失败');
            }

            setTimeout(() => {
                notification.success({
                    message: '登录成功',
                    description: `欢迎使用 IoT 协议配置系统！`,
                    duration: 2.5,
                });
            }, 150);

            router.push(HOMEPAGE);
        } catch (error) {
            console.error('登录失败:', error);
            message.error('登录失败，请检查用户名和密码');
        }
    };

    // 语言切换菜单
    const languageMenuItems: MenuProps['items'] = languageOptions.map((lang) => ({
        key: lang.value,
        label: (
            <div
                className={`flex items-center justify-between px-3 py-2 ${currentLanguage === lang.value ? 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-100' : ''}`}
            >
                <span className="mr-2">{lang.label}</span>
                {currentLanguage === lang.value && <span>✓</span>}
            </div>
        ),
        onClick: () => setCurrentLanguage(lang.value),
    }));

    return (
        <div className="box-border flex w-full h-screen bg-white dark:bg-gray-900">
            <LoginLeftView />

            <div className="relative flex-1 h-full bg-white dark:bg-gray-900 flex items-center justify-center">
                {/* 顶部右侧工具栏 */}
                <div className="fixed top-4 right-4 lg:top-6 lg:right-8 z-50 flex items-center justify-end">
                    <div
                        className="inline-block p-2 cursor-pointer select-none transition-all rounded-md text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-700"
                        onClick={toggleTheme}
                    >
                        <BulbOutlined className="text-base lg:text-lg" />
                    </div>
                    <Dropdown menu={{ items: languageMenuItems }} placement="bottomRight">
                        <div className="inline-block p-2 ml-2 lg:ml-4 cursor-pointer select-none transition-all rounded-md text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-700">
                            <GlobalOutlined className="text-base lg:text-lg" />
                        </div>
                    </Dropdown>
                </div>

                {/* 登录表单 */}
                <div className="w-full max-w-md px-6 lg:px-8 mx-auto">
                    <div className="box-border w-full">
                        {/* 移动端顶部 Logo */}
                        <div className="lg:hidden flex items-center justify-center mb-8">
                            <div className="text-4xl mr-2">🔧</div>
                            <h1 className="text-xl font-semibold text-gray-800 dark:text-gray-200">
                                IoT 配置
                            </h1>
                        </div>

                        <h3 className="text-2xl lg:text-3xl font-semibold text-gray-800 dark:text-gray-200">
                            用户登录
                        </h3>
                        <p className="mt-2 lg:mt-3 text-xs lg:text-sm text-gray-500 dark:text-gray-400">
                            欢迎登录 IoT 协议配置系统
                        </p>

                        <Form
                            form={form}
                            onFinish={handleLogin}
                            autoComplete="off"
                            className="mt-6"
                            initialValues={{
                                account: 'admin',
                                username: 'admin',
                                password: '123456',
                                rememberPassword: true,
                            }}
                        >
                            <Form.Item name="account">
                                <Select
                                    placeholder="选择预设账号"
                                    onChange={handleAccountChange}
                                    className="h-10"
                                    size="large"
                                >
                                    {accounts.map((account) => (
                                        <Option key={account.key} value={account.key}>
                                            {account.label}
                                        </Option>
                                    ))}
                                </Select>
                            </Form.Item>

                            <Form.Item
                                name="username"
                                rules={[{ required: true, message: '请输入用户名' }]}
                            >
                                <Input placeholder="用户名" className="h-10" size="large" />
                            </Form.Item>

                            <Form.Item
                                name="password"
                                rules={[{ required: true, message: '请输入密码' }]}
                            >
                                <Input.Password
                                    placeholder="密码"
                                    autoComplete="off"
                                    className="h-10"
                                    size="large"
                                />
                            </Form.Item>

                            {/* 拖拽验证 */}
                            <div className="relative w-full pb-5 mt-6">
                                <div
                                    className={`relative z-10 box-border w-full overflow-hidden select-none border border-transparent rounded-lg transition-all ${
                                        !isPassing && isClickPass
                                            ? 'border-red-500 dark:border-red-400'
                                            : ''
                                    }`}
                                >
                                    <DragVerify
                                        value={isPassing}
                                        onChange={setIsPassing}
                                        text="请拖动滑块完成验证"
                                        successText="验证成功"
                                    />
                                </div>
                                <p
                                    className={`absolute top-0 z-0 px-0.5 mt-3 text-xs text-red-500 dark:text-red-400 transition-all opacity-0 ${
                                        !isPassing && isClickPass
                                            ? 'opacity-100 transform translate-y-10'
                                            : ''
                                    }`}
                                >
                                    请完成滑块验证
                                </p>
                            </div>

                            <div className="flex items-center justify-between mt-3 text-xs lg:text-sm text-gray-500 dark:text-gray-400">
                                <Form.Item
                                    name="rememberPassword"
                                    valuePropName="checked"
                                    className="mb-0"
                                >
                                    <Checkbox>记住密码</Checkbox>
                                </Form.Item>
                                <a
                                    href="#"
                                    className="text-gray-700 dark:text-gray-300 no-underline hover:underline"
                                >
                                    忘记密码？
                                </a>
                            </div>

                            <div className="mt-6 lg:mt-8">
                                <Button
                                    type="primary"
                                    htmlType="submit"
                                    className="w-full h-10 text-white border-0"
                                    loading={loading}
                                    size="large"
                                >
                                    登录
                                </Button>
                            </div>
                        </Form>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Login;
