import { useState } from 'react';
import { Button, Form } from 'antd';
import { PlusOutlined } from '@ant-design/icons';

import type { FieldDefinition, FieldEditorProps } from './types';
import FieldCard from './FieldCard';
import FieldFormModal from './FieldFormModal';

const FieldEditorNew: React.FC<FieldEditorProps> = ({ value = [], onChange }) => {
    const [fields, setFields] = useState<FieldDefinition[]>(value);
    const [modalVisible, setModalVisible] = useState(false);
    const [editingField, setEditingField] = useState<FieldDefinition | null>(null);
    const [editingPath, setEditingPath] = useState<number[]>([]);
    const [fieldType, setFieldType] = useState<string>('unsigned');
    const [form] = Form.useForm();

    // 递归渲染字段卡片
    const renderFields = (
        fieldsList: FieldDefinition[],
        parentPath: number[] = [],
        level = 0,
    ): React.ReactNode => {
        return fieldsList.map((field, index) => {
            const currentPath = [...parentPath, index];

            return (
                <div key={currentPath.join('-')}>
                    <FieldCard
                        field={field}
                        path={currentPath}
                        level={level}
                        onEdit={() => handleEdit(field, currentPath)}
                        onDelete={() => handleDelete(currentPath)}
                        onCopy={() => handleCopy(currentPath)}
                        onAdd={() => handleAdd(currentPath)}
                        onInsertBefore={() => handleInsertBefore(currentPath)}
                    />
                    {/* 递归渲染子字段 */}
                    {field.fields &&
                        field.fields.length > 0 &&
                        renderFields(field.fields, currentPath, level + 1)}
                </div>
            );
        });
    };

    // 添加字段
    const handleAdd = (path: number[]) => {
        setEditingField(null);
        setEditingPath(path);
        form.resetFields();
        setModalVisible(true);
    };

    // 插入字段
    const handleInsertBefore = (path: number[]) => {
        setEditingField(null);
        setEditingPath([...path, -1]); // -1 表示插入
        form.resetFields();
        setModalVisible(true);
    };

    // 编辑字段
    const handleEdit = (field: FieldDefinition, path: number[]) => {
        setEditingField(field);
        setEditingPath(path);

        const formValues: any = { ...field };
        // 时间布局转文本
        if (field.layout) {
            formValues.layout_text = field.layout.join(',');
        }

        form.setFieldsValue(formValues);
        setFieldType(field.type);
        setModalVisible(true);
    };

    // 复制字段
    const handleCopy = (path: number[]) => {
        const field = getFieldByPath(fields, path);
        if (field) {
            const parentPath = path.slice(0, -1);
            const newFields = JSON.parse(JSON.stringify(fields));
            const targetArray =
                parentPath.length === 0
                    ? newFields
                    : getFieldByPath(newFields, parentPath)!.fields!;
            targetArray.splice(path[path.length - 1] + 1, 0, { ...field });
            updateFields(newFields);
        }
    };

    // 删除字段
    const handleDelete = (path: number[]) => {
        const parentPath = path.slice(0, -1);
        const index = path[path.length - 1];
        const newFields = JSON.parse(JSON.stringify(fields));

        if (parentPath.length === 0) {
            newFields.splice(index, 1);
        } else {
            const parent = getFieldByPath(newFields, parentPath);
            if (parent?.fields) {
                parent.fields.splice(index, 1);
            }
        }

        updateFields(newFields);
    };

    // 保存字段
    const handleSave = async () => {
        try {
            const values = await form.validateFields();
            const newField: FieldDefinition = { ...values };

            // 处理时间布局
            if (values.layout_text) {
                newField.layout = values.layout_text.split(',').map((s: string) => s.trim());
                delete newField.layout_text;
            }

            // 清理空值
            Object.keys(newField).forEach((key) => {
                if (
                    newField[key] === undefined ||
                    newField[key] === '' ||
                    newField[key] === false
                ) {
                    delete newField[key];
                }
            });

            const newFields = JSON.parse(JSON.stringify(fields));

            if (editingField) {
                // 更新
                updateFieldByPath(newFields, editingPath, newField);
            } else {
                // 添加或插入
                const isInsert =
                    editingPath.length > 0 && editingPath[editingPath.length - 1] === -1;

                if (isInsert) {
                    // 插入
                    const parentPath = editingPath.slice(0, -2);
                    const insertIndex = editingPath[editingPath.length - 2];
                    const targetArray =
                        parentPath.length === 0
                            ? newFields
                            : getFieldByPath(newFields, parentPath)!.fields!;
                    targetArray.splice(insertIndex, 0, newField);
                } else if (editingPath.length === 0) {
                    // 添加到根
                    newFields.push(newField);
                } else {
                    // 添加到子字段
                    const parent = getFieldByPath(newFields, editingPath);
                    if (!parent!.fields) {
                        parent!.fields = [];
                    }
                    parent!.fields.push(newField);
                }
            }

            updateFields(newFields);
            setModalVisible(false);
        } catch (error) {
            console.error('Validation failed:', error);
        }
    };

    // 工具函数
    const getFieldByPath = (
        fieldsList: FieldDefinition[],
        path: number[],
    ): FieldDefinition | null => {
        let current: any = fieldsList;
        for (const index of path) {
            if (!current[index]) return null;
            current = current[index];
        }
        return current;
    };

    const updateFieldByPath = (
        fieldsList: FieldDefinition[],
        path: number[],
        newField: FieldDefinition,
    ) => {
        let current: any = fieldsList;
        for (let i = 0; i < path.length - 1; i++) {
            current = current[path[i]].fields || current[path[i]];
        }
        current[path[path.length - 1]] = { ...current[path[path.length - 1]], ...newField };
    };

    const updateFields = (newFields: FieldDefinition[]) => {
        setFields(newFields);
        onChange?.(newFields);
    };

    return (
        <div className="w-full">
            {fields.length > 0 ? (
                <>
                    {renderFields(fields)}
                    <Button
                        type="dashed"
                        block
                        size="large"
                        icon={<PlusOutlined />}
                        onClick={() => handleAdd([])}
                        className="mt-4"
                    >
                        添加字段
                    </Button>
                </>
            ) : (
                <div className="text-center py-16 bg-gray-50 dark:bg-gray-800/50 rounded-lg border-2 border-dashed">
                    <p className="text-gray-500 mb-4">暂无字段</p>
                    <Button type="primary" icon={<PlusOutlined />} onClick={() => handleAdd([])}>
                        添加第一个字段
                    </Button>
                </div>
            )}

            <FieldFormModal
                visible={modalVisible}
                isEdit={!!editingField}
                fieldType={fieldType}
                onTypeChange={setFieldType}
                onOk={handleSave}
                onCancel={() => setModalVisible(false)}
                form={form}
            />
        </div>
    );
};

export default FieldEditorNew;
