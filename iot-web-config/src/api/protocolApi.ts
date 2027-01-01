import { api } from '@/lib/request';
import { ProtocolDefinition } from '@/types/protocol-definition';

/**
 * 协议定义类型
 */
export interface Protocol {
    id: number;
    code: string;
    name: string;
    /** 传输端口号 */
    transport: number;
    /** 传输类型 */
    trans_type: string;
    enabled: boolean;
    definition: ProtocolDefinition;
    created_at: string;
    updated_at: string;
}

/**
 * 创建协议参数
 */
export interface CreateProtocolParams {
    code: string;
    name: string;
    /** 传输端口号 */
    transport: number;
    /** 传输类型 */
    trans_type: string;
    enabled: boolean;
    definition: ProtocolDefinition;
}

/**
 * 更新协议参数
 */
export interface UpdateProtocolParams {
    name?: string;
    /** 传输端口号 */
    transport?: number;
    /** 传输类型 */
    trans_type?: string;
    enabled?: boolean;
    definition?: ProtocolDefinition;
}

/**
 * 协议列表查询参数
 */
export interface ProtocolListParams {
    page?: number;
    page_size?: number;
    /** 传输类型筛选 */
    trans_type?: string;
    enabled?: boolean;
    keyword?: string;
}

/**
 * 分页响应
 */
export interface PagedResponse<T> {
    data: T[];
    total: number;
    page: number;
    page_size: number;
}

/**
 * 协议API服务
 */
export class ProtocolService {
    /**
     * 获取协议列表
     */
    static async list(params?: ProtocolListParams): Promise<PagedResponse<Protocol>> {
        try {
            return await api.get<PagedResponse<Protocol>>({
                url: '/protocols',
                params,
            });
        } catch (error) {
            console.error('[ProtocolService] List failed:', error);
            throw error;
        }
    }

    /**
     * 获取单个协议详情
     */
    static async get(id: number): Promise<Protocol> {
        try {
            return await api.get<Protocol>({
                url: `/protocols/${id}`,
            });
        } catch (error) {
            console.error('[ProtocolService] Get failed:', error);
            throw error;
        }
    }

    /**
     * 根据 code 获取协议
     */
    static async getByCode(code: string): Promise<Protocol> {
        try {
            return await api.get<Protocol>({
                url: `/protocols/by-code/${code}`,
            });
        } catch (error) {
            console.error('[ProtocolService] Get by code failed:', error);
            throw error;
        }
    }

    /**
     * 创建协议
     */
    static async create(params: CreateProtocolParams): Promise<Protocol> {
        try {
            return await api.post<Protocol>({
                url: '/protocols',
                data: params,
            });
        } catch (error) {
            console.error('[ProtocolService] Create failed:', error);
            throw error;
        }
    }

    /**
     * 更新协议
     */
    static async update(id: number, params: UpdateProtocolParams): Promise<Protocol> {
        try {
            return await api.put<Protocol>({
                url: `/protocols/${id}`,
                data: params,
            });
        } catch (error) {
            console.error('[ProtocolService] Update failed:', error);
            throw error;
        }
    }

    /**
     * 删除协议
     */
    static async delete(id: number): Promise<void> {
        try {
            await api.delete({
                url: `/protocols/${id}`,
            });
        } catch (error) {
            console.error('[ProtocolService] Delete failed:', error);
            throw error;
        }
    }

    /**
     * 启用/禁用协议
     */
    static async toggleEnabled(id: number, enabled: boolean): Promise<Protocol> {
        try {
            return await api.patch<Protocol>({
                url: `/protocols/${id}/enabled`,
                data: { enabled },
            });
        } catch (error) {
            console.error('[ProtocolService] Toggle enabled failed:', error);
            throw error;
        }
    }
}

export const protocolApi = ProtocolService;
