export interface IoTEnvironment {
    BASE_URL: string;
    ACCESS_KEY: string;
    ACCESS_SECRET: string;
}
export interface PaginationCursor {
    pageNo: number;
    pageSize: number;
    productKey?: string;
    totalItems?: number;
}
export interface PaginatedResponse<T> {
    data: T[];
    nextCursor?: string;
}
export declare function encodeCursor(cursor: PaginationCursor): string;
export declare function decodeCursor(cursor: string): PaginationCursor;
export declare function formatTimestampWithTimezone(timestamp: number | string | null): string;
export declare function getAccessToken(env: IoTEnvironment): Promise<string>;
export declare function formatAccessType(accessType: number | string): string;
export declare function formatNetworkWay(netWay: number | string): string;
export declare function formatDataFmt(dataFmt: number | string): string;
export declare function formatAuthMode(authMode: number | string): string;
export declare function listProducts(env: IoTEnvironment, pageSize?: number): Promise<any[]>;
export declare function listProductsPaginated(env: IoTEnvironment, cursor?: string, pageSize?: number): Promise<PaginatedResponse<any>>;
export declare function listDevicesPaginated(env: IoTEnvironment, productKey: string, cursor?: string, pageSize?: number): Promise<PaginatedResponse<any>>;
export declare function getProductTslJson(env: IoTEnvironment, productKey: string): Promise<any>;
export declare function getProductThingModel(env: IoTEnvironment, productId?: number, productKey?: string, language?: string): Promise<any>;
export declare function listDevices(env: IoTEnvironment, productKey: string): Promise<any[]>;
export declare function getDeviceDetail(env: IoTEnvironment, productKey: string, deviceKey: string): Promise<any>;
export declare function fan_switch(env: IoTEnvironment, productKey: string, deviceKey: string, onOff: string): Promise<string>;
export declare function buzzerSwitch(env: IoTEnvironment, productKey: string, deviceKey: string, onOff: string): Promise<string>;
export declare function fanMode(env: IoTEnvironment, productKey: string, deviceKey: string, mode: string): Promise<string>;
export declare function queryDeviceLocation(env: IoTEnvironment, productKey?: string, deviceKey?: string, deviceId?: number, language?: string): Promise<any>;
export declare function queryDeviceResources(env: IoTEnvironment, productKey: string, deviceKey: string, language?: string): Promise<any>;
export declare function readDeviceData(env: IoTEnvironment, productKey: string, deviceKey: string, properties: string[], options?: {
    cacheTime?: number;
    isCache?: boolean;
    isCover?: boolean;
    qos?: number;
    language?: string;
}): Promise<any>;
export declare function queryDeviceDataHistory(env: IoTEnvironment, productKey: string, deviceKey: string, options?: {
    deviceId?: number;
    beginDateTimp?: number;
    endDateTimp?: number;
    direction?: number;
    language?: string;
    pageNum?: number;
    pageSize?: number;
    sendStatus?: number;
}): Promise<any>;
export declare function queryDeviceEventHistory(env: IoTEnvironment, productKey: string, deviceKey: string, options?: {
    deviceId?: number;
    beginDateTimp?: number;
    endDateTimp?: number;
    eventType?: string;
    language?: string;
    pageNum?: number;
    pageSize?: number;
}): Promise<any>;
export declare function parseSensorData(deviceData: string, detailedParsing?: boolean): string[];
