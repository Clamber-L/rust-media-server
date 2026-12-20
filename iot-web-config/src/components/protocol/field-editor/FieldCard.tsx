import { Button, Space } from 'antd';
import { PlusOutlined, DeleteOutlined, EditOutlined, CopyOutlined } from '@ant-design/icons';
import type { FieldDefinition } from './types';

interface FieldCardProps {
    field: FieldDefinition;
    path: number[];
    level: number;
    onEdit: () => void;
    onDelete: () => void;
    onCopy: () => void;
    onAdd: () => void;
    onInsertBefore: () => void;
}

const FieldCard: React.FC<FieldCardProps> = ({
    field,
    level,
    onEdit,
    onDelete,
    onCopy,
    onAdd,
    onInsertBefore,
}) => {
    const isComposite = ['struct', 'repeat'].includes(field.type);

    return (
        <div className={`${level > 0 ? 'ml-6' : ''} mb-1.5`}>
            <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded px-3 py-2 hover:border-blue-400 dark:hover:border-blue-600 transition-colors">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-xs flex-1 overflow-hidden">
                        {/* 字段标识 */}
                        {field.name && (
                            <code className="px-1.5 py-0.5 bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200 rounded shrink-0">
                                {field.name}
                            </code>
                        )}

                        {/* 字段名称 */}
                        {field.title && (
                            <span className="text-gray-700 dark:text-gray-300 font-medium shrink-0">
                                {field.title}
                            </span>
                        )}

                        {/* 字段类型 */}
                        <span className="px-2 py-0.5 bg-blue-500 text-white rounded font-medium shrink-0">
                            {field.type}
                        </span>

                        {/* 字段长度 */}
                        {field.len && (
                            <span className="text-gray-500 dark:text-gray-400 shrink-0">
                                len:<span className="text-gray-900 dark:text-gray-100 font-medium ml-0.5">{field.len}</span>
                            </span>
                        )}

                        {/* 字节序 */}
                        {field.endian && (
                            <span className="text-gray-500 dark:text-gray-400 shrink-0">
                                {field.endian === 'big' ? '大端' : '小端'}
                            </span>
                        )}

                        {/* 其他属性 */}
                        {field.fixed_value && (
                            <span className="text-purple-600 dark:text-purple-400 font-mono shrink-0">
                                "{field.fixed_value}"
                            </span>
                        )}
                        {field.scale && (
                            <span className="text-purple-600 dark:text-purple-400 shrink-0">×{field.scale}</span>
                        )}
                        {field.unit && (
                            <span className="text-green-600 dark:text-green-400 shrink-0">{field.unit}</span>
                        )}

                        {/* 标记 */}
                        {field.is_cmd_field && (
                            <span className="px-1.5 py-0.5 bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-400 rounded shrink-0">
                                命令字
                            </span>
                        )}
                        {field.is_msg_type_field && (
                            <span className="px-1.5 py-0.5 bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-400 rounded shrink-0">
                                消息类型
                            </span>
                        )}
                        {field.is_check_sum && (
                            <span className="px-1.5 py-0.5 bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400 rounded shrink-0">
                                校验
                            </span>
                        )}
                        {field.is_length_sum && (
                            <span className="px-1.5 py-0.5 bg-cyan-100 dark:bg-cyan-900/30 text-cyan-700 dark:text-cyan-400 rounded shrink-0">
                                长度
                            </span>
                        )}
                        {field.trim && (
                            <span className="px-1.5 py-0.5 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 rounded shrink-0">
                                去尾
                            </span>
                        )}
                    </div>

                    {/* 操作按钮 */}
                    <Space size={2} className="shrink-0">
                        <Button
                            size="small"
                            type="text"
                            icon={<PlusOutlined />}
                            onClick={onInsertBefore}
                            title="插入"
                        />
                        {isComposite && (
                            <Button
                                size="small"
                                type="text"
                                icon={<PlusOutlined />}
                                onClick={onAdd}
                                title="添加子项"
                                className="text-green-600 hover:text-green-700"
                            />
                        )}
                        <Button size="small" type="text" icon={<EditOutlined />} onClick={onEdit} title="编辑" />
                        <Button size="small" type="text" icon={<CopyOutlined />} onClick={onCopy} title="复制" />
                        <Button size="small" type="text" danger icon={<DeleteOutlined />} onClick={onDelete} title="删除" />
                    </Space>
                </div>
            </div>
        </div>
    );
};

export default FieldCard;
