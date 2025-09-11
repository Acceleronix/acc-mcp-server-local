// IoT API utilities for Local MCP Server
import { z } from "zod";

export interface IoTEnvironment {
  BASE_URL: string;
  ACCESS_KEY: string;
  ACCESS_SECRET: string;
}

// Pagination cursor interface
export interface PaginationCursor {
  pageNo: number;
  pageSize: number;
  productKey?: string;
  totalItems?: number;
}

// Pagination response interface
export interface PaginatedResponse<T> {
  data: T[];
  nextCursor?: string;
}

// Encode cursor to base64 string
export function encodeCursor(cursor: PaginationCursor): string {
  const cursorStr = JSON.stringify(cursor);
  return Buffer.from(cursorStr).toString('base64');
}

// Decode cursor from base64 string
export function decodeCursor(cursor: string): PaginationCursor {
  try {
    const cursorStr = Buffer.from(cursor, 'base64').toString();
    return JSON.parse(cursorStr);
  } catch (error) {
    throw new Error('Invalid cursor format');
  }
}

// Global token cache
let accessToken: string | null = null;
let tokenExpiry: number = 0;

export function formatTimestampWithTimezone(timestamp: number | string | null): string {
  if (!timestamp || timestamp === 0) {
    return "N/A";
  }

  try {
    const ts = typeof timestamp === 'string' ? parseFloat(timestamp) : timestamp;
    const date = new Date(ts);
    
    // UTC time
    const utcTime = date.toISOString().replace('T', ' ').replace('Z', ' UTC');
    
    // UTC+8 time
    const utc8Date = new Date(date.getTime() + 8 * 60 * 60 * 1000);
    const utc8Time = utc8Date.toISOString().replace('T', ' ').replace('Z', ' UTC+8');
    
    return `${utcTime} / ${utc8Time}`;
  } catch (error) {
      if (process.env.NODE_ENV === 'development') {
      console.error(`Timestamp conversion error for ${timestamp}:`, error);
    }
    return `Error: Invalid timestamp (${timestamp})`;
  }
}

export async function getAccessToken(env: IoTEnvironment): Promise<string> {
  // Check if current token is still valid
  if (accessToken && Date.now() < tokenExpiry) {
    return accessToken;
  }

  const timestamp = Date.now().toString();
  const usernameParams = {
    ver: '1',
    auth_mode: 'accessKey',
    sign_method: 'sha256',
    access_key: env.ACCESS_KEY,
    timestamp: timestamp
  };

  const usernameParamsStr = Object.entries(usernameParams)
    .map(([k, v]) => `${k}=${v}`)
    .join('&');
  
  // Use specific safe characters for URL encoding to match Python implementation
  // Python uses: urllib.parse.quote(username_plain, safe="!'()*-._~")
  const username = encodeURIComponent(usernameParamsStr)
    .replace(/%21/g, '!')  // !
    .replace(/%27/g, "'")  // '
    .replace(/%28/g, '(')  // (
    .replace(/%29/g, ')')  // )
    .replace(/%2A/g, '*')  // *
    .replace(/%2D/g, '-')  // -
    .replace(/%2E/g, '.')  // .
    .replace(/%5F/g, '_')  // _
    .replace(/%7E/g, '~'); // ~
  
  // Generate password hash using Node.js crypto
  const crypto = await import('crypto');
  const passwordPlain = `${usernameParamsStr}${env.ACCESS_SECRET}`;
  const password = crypto.createHash('sha256').update(passwordPlain).digest('hex');

  const url = `${env.BASE_URL}/v2/quecauth/accessKeyAuthrize/accessKeyLogin?grant_type=password&username=${username}&password=${password}`;

  try {
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      }
    });

    if (!response.ok) {
      throw new Error(`Authentication failed: ${response.status} ${response.statusText}`);
    }

    const data = await response.json() as any;
    
    // Try both response structures - first Python style, then original
    const accessTokenFromResponse = data.access_token || data.result?.access_token;
    
    if (!accessTokenFromResponse) {
      throw new Error(`Authentication failed: ${data.message || data.msg || 'No access token in response'}`);
    }

    accessToken = accessTokenFromResponse;
    // Set expiry time (default to 1 hour if not provided)
    // Handle different response structures for expires_in
    const expiresIn = data.result?.expires_in || data.expires_in || 3600;
    tokenExpiry = Date.now() + (expiresIn * 1000) - 60000; // Refresh 1 minute early

    return accessToken!;
  } catch (error) {
    if (process.env.NODE_ENV === 'development') {
      console.error('Error getting access token:', error);
    }
    throw error;
  }
}

export function formatAccessType(accessType: number | string): string {
  const type = Number(accessType);
  switch (type) {
    case 1: return "Single-category Transparent Transmission";
    case 2: return "Multi-category Transparent Transmission";
    case 3: return "Product Template";
    case 4: return "Gateway";
    case 5: return "Gateway Sub-device";
    default: return `Unknown Access Type (${accessType})`;
  }
}

export function formatNetworkWay(netWay: number | string): string {
  const way = Number(netWay);
  switch (way) {
    case 1: return "Cellular Network";
    case 2: return "WiFi";
    case 3: return "Ethernet";
    case 4: return "LoRaWAN";
    case 5: return "NB-IoT";
    case 6: return "LTE-M";
    case 7: return "Other";
    default: return `Unknown Network (${netWay})`;
  }
}

export function formatDataFmt(dataFmt: number | string): string {
  const fmt = Number(dataFmt);
  switch (fmt) {
    case 1: return "JSON";
    case 2: return "Binary";
    case 3: return "Thing Model";
    default: return `Unknown Format (${dataFmt})`;
  }
}

export function formatAuthMode(authMode: number | string): string {
  const mode = Number(authMode);
  switch (mode) {
    case 1: return "Certificate Authentication";
    case 2: return "Key Authentication";
    case 3: return "PSK Authentication";
    default: return `Unknown Auth Mode (${authMode})`;
  }
}

// API wrapper function for making authenticated requests
async function makeApiRequest(env: IoTEnvironment, endpoint: string, options: RequestInit = {}): Promise<any> {
  const token = await getAccessToken(env);
  
  const response = await fetch(`${env.BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      'Authorization': token,      'Content-Type': 'application/json',
      ...options.headers
    }
  });

  if (!response.ok) {
    throw new Error(`API request failed: ${response.status} ${response.statusText}`);
  }

  return response.json();
}

// List products
export async function listProducts(env: IoTEnvironment, pageSize: number = 100): Promise<any[]> {
  const data = await makeApiRequest(env, `/v2/quecproductmgr/r3/openapi/products?pageNum=1&pageSize=${pageSize}`);
  
  if (data.code !== 200) {
    throw new Error(`Failed to list products: ${data.msg || data.message}`);
  }
  
  return data.data || [];
}

// List products with pagination
export async function listProductsPaginated(env: IoTEnvironment, cursor?: string, pageSize: number = 15): Promise<PaginatedResponse<any>> {
  let pageNo = 1;
  
  if (cursor) {
    const decodedCursor = decodeCursor(cursor);
    pageNo = decodedCursor.pageNo;
  }
  
  const data = await makeApiRequest(env, `/v2/quecproductmgr/r3/openapi/products?pageNum=${pageNo}&pageSize=${pageSize}`);
  
  if (data.code !== 200) {
    throw new Error(`Failed to list products: ${data.msg || data.message}`);
  }

  const products = data.data || [];
  const totalPages = data.pages || 1;
  
  let nextCursor: string | undefined;
  if (pageNo < totalPages) {
    nextCursor = encodeCursor({
      pageNo: pageNo + 1,
      pageSize: pageSize,
      totalItems: data.total
    });
  }
  
  return {
    data: products,
    nextCursor
  };
}

// List devices with pagination
export async function listDevicesPaginated(env: IoTEnvironment, productKey: string, cursor?: string, pageSize: number = 15): Promise<PaginatedResponse<any>> {
  let pageNo = 1;
  
  if (cursor) {
    const decodedCursor = decodeCursor(cursor);
    pageNo = decodedCursor.pageNo;
  }
  
  const data = await makeApiRequest(env, `/v2/devicemgr/r3/openapi/product/device/overview?productKey=${productKey}&pageSize=${pageSize}&pageNo=${pageNo}`);
  
  if (data.code !== 200) {
    throw new Error(`Failed to list devices: ${data.msg || data.message}`);
  }

  const devices = data.data || [];
  const totalPages = data.pages || 1;
  
  let nextCursor: string | undefined;
  if (pageNo < totalPages) {
    nextCursor = encodeCursor({
      pageNo: pageNo + 1,
      pageSize: pageSize,
      productKey: productKey,
      totalItems: data.total
    });
  }
  
  return {
    data: devices,
    nextCursor
  };
}

// Get product TSL JSON
export async function getProductTslJson(env: IoTEnvironment, productKey: string): Promise<any> {
  const data = await makeApiRequest(env, `/v2/quectsl/openapi/product/export/tslFile?productKey=${productKey}`);
  
  if (data.code !== 200) {
    throw new Error(`Failed to get TSL: ${data.msg || data.message}`);
  }
  
  return data.data || {};
}

// Get product thing model
export async function getProductThingModel(env: IoTEnvironment, productId?: number, productKey?: string, language: string = 'CN'): Promise<any> {
  let endpoint = `/v2/quectsl/openapi/product/export/tslFile?language=${language}`;
  
  if (productId) {
    endpoint += `&productId=${productId}`;
  } else if (productKey) {
    endpoint += `&productKey=${productKey}`;
  } else {
    throw new Error('Either productId or productKey must be provided');
  }
  
  const data = await makeApiRequest(env, endpoint);
  
  if (data.code !== 200) {
    throw new Error(`Failed to get thing model: ${data.msg || data.message}`);
  }
  
  return data.data || {};
}

// List devices
export async function listDevices(env: IoTEnvironment, productKey: string): Promise<any[]> {
  const data = await makeApiRequest(env, `/v2/devicemgr/r3/openapi/product/device/overview?productKey=${productKey}&pageNo=1&pageSize=1000`);
  
  if (data.code !== 200) {
    throw new Error(`Failed to list devices: ${data.msg || data.message}`);
  }
  
  return data.data || [];
}

// Get device detail
export async function getDeviceDetail(env: IoTEnvironment, productKey: string, deviceKey: string): Promise<any> {
  const data = await makeApiRequest(env, `/v2/devicemgr/r3/openapi/device/detail?productKey=${productKey}&deviceKey=${deviceKey}`);
  
  if (data.code !== 200) {
    throw new Error(`Failed to get device detail: ${data.msg || data.message}`);
  }
  
  const deviceDetail = data.data || {};
  
  // Format timestamps
  deviceDetail.formattedCreateTime = formatTimestampWithTimezone(deviceDetail.createTime);
  deviceDetail.formattedActivedTime = formatTimestampWithTimezone(deviceDetail.activedTime);
  deviceDetail.formattedFirstConnTime = formatTimestampWithTimezone(deviceDetail.firstConnTime);
  deviceDetail.formattedLastConnTime = formatTimestampWithTimezone(deviceDetail.lastConnTime);
  deviceDetail.formattedLastOfflineTime = formatTimestampWithTimezone(deviceDetail.lastOfflineTime);
  deviceDetail.formattedUpdateTime = formatTimestampWithTimezone(deviceDetail.updateTime);
  
  return deviceDetail;
}

// Fan switch control
export async function fan_switch(env: IoTEnvironment, productKey: string, deviceKey: string, onOff: string): Promise<string> {
  // Map on/off to TSL model string values (matching original working code)
  const switchState = onOff.toLowerCase() === 'on' ? 'true' : 'false';
  
  const payload = {
    data: `[{"FAN_SWITCH":"${switchState}"}]`,
    devices: [deviceKey],
    productKey: productKey
  };

  const data = await makeApiRequest(env, '/v2/deviceshadow/r3/openapi/dm/writeData', {
    method: 'POST',
    body: JSON.stringify(payload)
  });

  if (data.code !== 200) {
    throw new Error(`Failed to control fan switch: ${data.msg || data.message}`);
  }

  if (data.code === 200 && data.data?.[0]?.code === 200) {
    const action = onOff.toLowerCase() === 'on' ? 'Open' : 'Close';
    return `Success: FAN_SWITCH set to ${action} (${switchState})`;
  } else {
    throw new Error(data.msg || data.message || 'Unknown error');
  }
}

// Buzzer switch control
export async function buzzerSwitch(env: IoTEnvironment, productKey: string, deviceKey: string, onOff: string): Promise<string> {
  // Map on/off to TSL model string values for buzzer
  const switchState = onOff.toLowerCase() === 'on' ? 'true' : 'false';
  
  const payload = {
    data: `[{"BUZZER_SWITCH":"${switchState}"}]`,
    devices: [deviceKey],
    productKey: productKey
  };

  const data = await makeApiRequest(env, '/v2/deviceshadow/r3/openapi/dm/writeData', {
    method: 'POST',
    body: JSON.stringify(payload)
  });

  if (data.code !== 200) {
    throw new Error(`Failed to control buzzer switch: ${data.msg || data.message}`);
  }

  if (data.code === 200 && data.data?.[0]?.code === 200) {
    const action = onOff.toLowerCase() === 'on' ? 'Open' : 'Close';
    return `Success: BUZZER_SWITCH set to ${action} (${switchState})`;
  } else {
    throw new Error(data.msg || data.message || 'Unknown error');
  }
}

// Fan mode control
export async function fanMode(env: IoTEnvironment, productKey: string, deviceKey: string, mode: string): Promise<string> {
  // Map mode names to TSL model values (strings, matching original working code)
  const modeMapping: { [key: string]: string } = {
    'low': '1',
    'medium': '2',
    'high': '3',
    '1': '1',
    '2': '2',
    '3': '3'
  };
  
  const normalizedMode = mode.toLowerCase().trim();
  const modeValue = modeMapping[normalizedMode];
  
  if (!modeValue) {
    throw new Error(`Invalid fan mode: ${mode}. Valid modes are: low, medium, high (or 1, 2, 3)`);
  }
  
  const payload = {
    data: `[{"FAN_MODE":"${modeValue}"}]`,
    devices: [deviceKey],
    productKey: productKey
  };

  const data = await makeApiRequest(env, '/v2/deviceshadow/r3/openapi/dm/writeData', {
    method: 'POST',
    body: JSON.stringify(payload)
  });

  if (data.code !== 200) {
    throw new Error(`Failed to set fan mode: ${data.msg || data.message}`);
  }

  if (data.code === 200 && data.data?.[0]?.code === 200) {
    const modeNames = { '1': 'Low speed', '2': 'Medium speed', '3': 'High speed' };
    const modeName = modeNames[modeValue as keyof typeof modeNames];
    return `Success: FAN_MODE set to ${modeName} (${modeValue})`;
  } else {
    throw new Error(data.msg || data.message || 'Unknown error');
  }
}

// Query device location
export async function queryDeviceLocation(env: IoTEnvironment, productKey?: string, deviceKey?: string, deviceId?: number, language: string = 'CN'): Promise<any> {
  let endpoint: string;
  
  if (deviceId) {
    endpoint = `/v2/deviceshadow/r1/openapi/device/getlocation?deviceId=${deviceId}&language=${language}`;
  } else if (productKey && deviceKey) {
    endpoint = `/v2/deviceshadow/r1/openapi/device/getlocation?productKey=${productKey}&deviceKey=${deviceKey}&language=${language}`;
  } else {
    throw new Error('Either deviceId or both productKey and deviceKey must be provided');
  }
  
  const data = await makeApiRequest(env, endpoint);
  
  if (data.code !== 200) {
    throw new Error(`Failed to query device location: ${data.msg || data.message}`);
  }
  
  const locationData = data.data || {};
  locationData.formattedLocateTime = formatTimestampWithTimezone(locationData.locateTime);
  
  return locationData;
}

// Query device resources
export async function queryDeviceResources(env: IoTEnvironment, productKey: string, deviceKey: string, language: string = 'CN'): Promise<any> {
  const data = await makeApiRequest(env, `/v2/deviceshadow/r2/openapi/device/resource?productKey=${productKey}&deviceKey=${deviceKey}&language=${language}`);
  
  if (data.code !== 200) {
    throw new Error(`Failed to query device resources: ${data.msg || data.message}`);
  }
  
  return data.data || {};
}

// Read device data
export async function readDeviceData(env: IoTEnvironment, productKey: string, deviceKey: string, properties: string[], options: {
  cacheTime?: number;
  isCache?: boolean;
  isCover?: boolean;
  qos?: number;
  language?: string;
} = {}): Promise<any> {
  const dataString = JSON.stringify(properties);
  
  const payload = {
    productKey,
    devices: [deviceKey],
    data: dataString,
    cacheTime: options.cacheTime || 600,
    isCache: options.isCache || false,
    isCover: options.isCover || false,
    qos: options.qos || 1
  };

  const data = await makeApiRequest(env, '/v2/deviceshadow/r3/openapi/dm/readData', {
    method: 'POST',
    body: JSON.stringify(payload)
  });

  if (data.code !== 200) {
    throw new Error(`Failed to read device data: ${data.msg || data.message}`);
  }

  return data.data || [];
}

// Query device data history - Exact copy from reference implementation
export async function queryDeviceDataHistory(
  env: IoTEnvironment,
  productKey: string,
  deviceKey: string,
  options: {
    deviceId?: number;
    beginDateTimp?: number;
    endDateTimp?: number;
    direction?: number;
    language?: string;
    pageNum?: number;
    pageSize?: number;
    sendStatus?: number;
  } = {}
): Promise<any> {
  const url = `${env.BASE_URL}/v2/quecdatastorage/r1/openapi/device/data/history`;
  
  const {
    deviceId,
    beginDateTimp,
    endDateTimp,
    direction,
    language = 'CN',
    pageNum = 1,
    pageSize = 10,
    sendStatus
  } = options;
  
  const params = new URLSearchParams({
    productKey,
    deviceKey,
    language,
    pageNum: pageNum.toString(),
    pageSize: pageSize.toString()
  });
  
  if (deviceId !== undefined) {
    params.append('deviceId', deviceId.toString());
  }
  if (beginDateTimp !== undefined) {
    params.append('beginDateTimp', beginDateTimp.toString());
  }
  if (endDateTimp !== undefined) {
    params.append('endDateTimp', endDateTimp.toString());
  }
  if (direction !== undefined) {
    params.append('direction', direction.toString());
  }
  if (sendStatus !== undefined) {
    params.append('sendStatus', sendStatus.toString());
  }
  
  try {
    const token = await getAccessToken(env);
    const response = await fetch(`${url}?${params}`, {
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        "Authorization": token
      }
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const content = await response.json() as any;
    
    // Handle different code formats as seen in Python implementation
    const apiCode = content.code;
    if (typeof apiCode === 'object' && Object.keys(apiCode).length === 0) {
      // Empty object code, assume success if data exists
      if (!content.data) {
        throw new Error(content.msg || 'Unknown API error with empty code object');
      }
    } else if (typeof apiCode === 'number' && apiCode !== 200) {
      throw new Error(content.msg || 'Unknown error');
    } else if (typeof apiCode !== 'number' && !(typeof apiCode === 'object' && Object.keys(apiCode).length === 0)) {
      // Unexpected code format
      if (!content.data) {
        throw new Error(`API response has unexpected code format: ${apiCode}`);
      }
    }
    
    return content;
  } catch (error) {
    console.error('API Error:', error);
    throw new Error('Failed to query device data history');
  }
}

// Query device event history
export async function queryDeviceEventHistory(env: IoTEnvironment, productKey: string, deviceKey: string, options: {
  deviceId?: number;
  beginDateTimp?: number;
  endDateTimp?: number;
  eventType?: string;
  language?: string;
  pageNum?: number;
  pageSize?: number;
} = {}): Promise<any> {
  let endpoint = `/v2/quecdatastorage/r1/openapi/device/eventdata/history?productKey=${productKey}&deviceKey=${deviceKey}`;
  
  Object.entries(options).forEach(([key, value]) => {
    if (value !== undefined) {
      endpoint += `&${key}=${value}`;
    }
  });
  
  const data = await makeApiRequest(env, endpoint);
  
  if (data.code !== 200) {
    throw new Error(`Failed to query device event history: ${data.msg || data.message}`);
  }
  
  return data.data || {};
}


// Parse sensor data with unified logic
export function parseSensorData(deviceData: string, detailedParsing: boolean = false): string[] {
  const output: string[] = [];
  
  try {
    const parsedData = JSON.parse(deviceData);
    if (Array.isArray(parsedData)) {
      output.push(detailedParsing ? `   🔍 Parsed Sensor Values:` : `  🔍 Parsed Sensor Values:`);
      
      parsedData.forEach((item: any) => {
        if (item.id && item.value !== undefined) {
          if (typeof item.value === 'number' || typeof item.value === 'string') {
            let sensorInfo = '';
            const indent = detailedParsing ? '      ' : '     ';
            
            if (detailedParsing) {
              const numValue = parseFloat(item.value.toString());
              const isValidValue = numValue !== 0 || [11, 12, 13].includes(item.id);
              const status = isValidValue ? '✅' : '⚠️ ';
              
              if (item.id === 3) {
                sensorInfo = `${status} Temperature1 (ID ${item.id}): ${item.value}°C`;
              } else if (item.id === 4) {
                sensorInfo = `${status} Humidity (ID ${item.id}): ${item.value}%`;
              } else if (item.id === 5) {
                sensorInfo = `${status} Temperature2 (ID ${item.id}): ${item.value}°C ${!isValidValue ? '(压力传感器温度，可能不准)' : ''}`;
              } else if (item.id === 6) {
                sensorInfo = `${status} Pressure (ID ${item.id}): ${item.value} Pa`;
              } else {
                sensorInfo = `${status} Property ID ${item.id}: ${item.value}`;
              }
            } else {
              sensorInfo = `Property ID ${item.id}: ${item.value}`;
            }
            
            output.push(`${indent}${sensorInfo}`);
          } else if (Array.isArray(item.value)) {
            item.value.forEach((subItem: any) => {
              if (subItem.id !== undefined && subItem.value !== undefined) {
                let sensorName = `Property ${item.id}.${subItem.id}`;
                let unit = '';
                const indent = detailedParsing ? '      ' : '     ';
                
                if ([3, 'temperature', 'temperature1'].includes(subItem.id)) {
                  sensorName = "🌡️  Temperature";
                  unit = '°C';
                } else if ([4, 'humidity'].includes(subItem.id)) {
                  sensorName = "💧 Humidity"; 
                  unit = '%';
                }
                
                output.push(`${indent}${sensorName}: ${subItem.value}${unit}`);
              }
            });
          }
        }
      });
    }
  } catch (e) {
    const prefix = detailedParsing ? '   📄 Raw Data:' : '  📄 Raw Thing Model Data:';
    output.push(`${prefix} ${deviceData}`);
  }
  
  return output;
}

