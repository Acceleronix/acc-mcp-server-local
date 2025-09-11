// Local IoT MCP Server implementation using standard MCP SDK
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { CallToolRequestSchema, ListToolsRequestSchema, } from "@modelcontextprotocol/sdk/types.js";
import { listProducts, listProductsPaginated, listDevicesPaginated, getProductTslJson, getProductThingModel, getDeviceDetail, fan_switch, buzzerSwitch, fanMode, queryDeviceLocation, queryDeviceResources, readDeviceData, queryDeviceDataHistory, queryDeviceEventHistory, formatTimestampWithTimezone, formatAccessType, formatNetworkWay, formatDataFmt, formatAuthMode, getAccessToken } from "./local-iot-utils.js";
export class LocalIoTMCPServer {
    server;
    env;
    constructor(env) {
        this.env = env;
        this.server = new Server({
            name: "Acceleronix IoT Local MCP Server",
            version: "1.0.0",
        }, {
            capabilities: {
                tools: {},
            },
        });
        this.setupTools();
    }
    setupTools() {
        this.server.setRequestHandler(ListToolsRequestSchema, async () => ({
            tools: [
                {
                    name: "list_products_paginated",
                    description: "List IoT products with pagination support",
                    inputSchema: {
                        type: "object",
                        properties: {
                            cursor: {
                                type: "string",
                                description: "Pagination cursor for next page (optional)"
                            }
                        }
                    }
                },
                {
                    name: "list_products_detailed",
                    description: "List all IoT products with detailed information",
                    inputSchema: {
                        type: "object",
                        properties: {
                            page_size: {
                                type: "number",
                                description: "Number of products per page (default: 100)",
                                default: 100
                            }
                        }
                    }
                },
                {
                    name: "list_devices_paginated",
                    description: "List devices for a product with pagination support",
                    inputSchema: {
                        type: "object",
                        properties: {
                            product_key: {
                                type: "string",
                                description: "Product key to list devices for"
                            },
                            cursor: {
                                type: "string",
                                description: "Pagination cursor for next page (optional)"
                            }
                        },
                        required: ["product_key"]
                    }
                },
                {
                    name: "get_device_details",
                    description: "Get detailed information about a device",
                    inputSchema: {
                        type: "object",
                        properties: {
                            product_key: {
                                type: "string",
                                description: "Product key"
                            },
                            device_key: {
                                type: "string",
                                description: "Device key"
                            }
                        },
                        required: ["product_key", "device_key"]
                    }
                },
                {
                    name: "get_product_definition",
                    description: "Get TSL definition for a product",
                    inputSchema: {
                        type: "object",
                        properties: {
                            product_key: {
                                type: "string",
                                description: "Product key to get TSL definition for"
                            }
                        },
                        required: ["product_key"]
                    }
                },
                {
                    name: "get_product_thing_model",
                    description: "Get thing model for a product",
                    inputSchema: {
                        type: "object",
                        properties: {
                            product_id: {
                                type: "number",
                                description: "Product ID (takes precedence over product_key)"
                            },
                            product_key: {
                                type: "string",
                                description: "Product Key"
                            },
                            language: {
                                type: "string",
                                description: "Language setting CN/EN (default: CN)",
                                default: "CN"
                            }
                        }
                    }
                },
                {
                    name: "fan_switch",
                    description: "Control device fan switch (FAN_SWITCH property based on TSL model)",
                    inputSchema: {
                        type: "object",
                        properties: {
                            product_key: {
                                type: "string",
                                description: "Product key identifying the product"
                            },
                            device_key: {
                                type: "string",
                                description: "Device key identifying the specific device"
                            },
                            on_off: {
                                type: "string",
                                description: "\"on\" to turn on fan (Open), \"off\" to turn off fan (Close)"
                            }
                        },
                        required: ["product_key", "device_key", "on_off"]
                    }
                },
                {
                    name: "set_fan_mode",
                    description: "Set device fan speed mode (FAN_MODE property based on TSL model)",
                    inputSchema: {
                        type: "object",
                        properties: {
                            product_key: {
                                type: "string",
                                description: "Product key identifying the product"
                            },
                            device_key: {
                                type: "string",
                                description: "Device key identifying the specific device"
                            },
                            mode: {
                                type: "string",
                                description: "Fan speed mode: \"low\" or \"1\" (Low speed), \"medium\" or \"2\" (Medium speed), \"high\" or \"3\" (High speed)"
                            }
                        },
                        required: ["product_key", "device_key", "mode"]
                    }
                },
                {
                    name: "buzzer_switch",
                    description: "Control device buzzer switch (BUZZER_SWITCH property based on TSL model)",
                    inputSchema: {
                        type: "object",
                        properties: {
                            product_key: {
                                type: "string",
                                description: "Product key identifying the product"
                            },
                            device_key: {
                                type: "string",
                                description: "Device key identifying the specific device"
                            },
                            on_off: {
                                type: "string",
                                description: "\"on\" to turn on buzzer (Open), \"off\" to turn off buzzer (Close)"
                            }
                        },
                        required: ["product_key", "device_key", "on_off"]
                    }
                },
                {
                    name: "query_device_location",
                    description: "Get device location information",
                    inputSchema: {
                        type: "object",
                        properties: {
                            product_key: {
                                type: "string",
                                description: "Product key (required if device_id is not provided)"
                            },
                            device_key: {
                                type: "string",
                                description: "Device key (required if device_id is not provided)"
                            },
                            device_id: {
                                type: "number",
                                description: "Device ID (takes precedence over product_key/device_key)"
                            },
                            language: {
                                type: "string",
                                description: "Language setting CN/EN (default: CN)",
                                default: "CN"
                            },
                            include_raw_data: {
                                type: "boolean",
                                description: "Include raw JSON data in response (default: false)",
                                default: false
                            }
                        }
                    }
                },
                {
                    name: "query_device_resources",
                    description: "Get device resource information",
                    inputSchema: {
                        type: "object",
                        properties: {
                            product_key: {
                                type: "string",
                                description: "Product key"
                            },
                            device_key: {
                                type: "string",
                                description: "Device key"
                            },
                            language: {
                                type: "string",
                                description: "Language setting CN/EN (default: CN)",
                                default: "CN"
                            }
                        },
                        required: ["product_key", "device_key"]
                    }
                },
                {
                    name: "read_device_shadow_data",
                    description: "Read comprehensive device shadow data including properties and events",
                    inputSchema: {
                        type: "object",
                        properties: {
                            product_key: {
                                type: "string",
                                description: "Product key"
                            },
                            device_key: {
                                type: "string",
                                description: "Device key"
                            },
                            properties: {
                                type: "array",
                                items: { type: "string" },
                                description: "Array of property keys to read"
                            },
                            cache_time: {
                                type: "number",
                                description: "Cache time in seconds (default: 600)",
                                default: 600
                            },
                            is_cache: {
                                type: "boolean",
                                description: "Whether to enable caching (default: false)",
                                default: false
                            },
                            is_cover: {
                                type: "boolean",
                                description: "Whether to overwrite previously sent data (default: false)",
                                default: false
                            },
                            qos: {
                                type: "number",
                                description: "QoS level setting (default: 1)",
                                default: 1
                            },
                            language: {
                                type: "string",
                                description: "Language setting CN/EN (default: CN)",
                                default: "CN"
                            }
                        },
                        required: ["product_key", "device_key", "properties"]
                    }
                },
                {
                    name: "read_device_properties",
                    description: "Read specific device properties with simplified output",
                    inputSchema: {
                        type: "object",
                        properties: {
                            product_key: {
                                type: "string",
                                description: "Product key"
                            },
                            device_key: {
                                type: "string",
                                description: "Device key"
                            },
                            properties: {
                                type: "array",
                                items: { type: "string" },
                                description: "Array of property keys to read (if not provided, will try to read all available properties)"
                            }
                        },
                        required: ["product_key", "device_key"]
                    }
                },
                {
                    name: "get_device_data_history",
                    description: "Query historical device data with flexible time range and aggregation options",
                    inputSchema: {
                        type: "object",
                        properties: {
                            product_key: {
                                type: "string",
                                description: "Product key"
                            },
                            device_key: {
                                type: "string",
                                description: "Device key"
                            },
                            device_id: {
                                type: "number",
                                description: "Device ID (optional, takes precedence over productKey/deviceKey)"
                            },
                            begin_date_timp: {
                                type: "number",
                                description: "Start time (timestamp in milliseconds, optional)"
                            },
                            end_date_timp: {
                                type: "number",
                                description: "End time (timestamp in milliseconds, optional)"
                            },
                            direction: {
                                type: "number",
                                description: "Data type: 1 - UP (uplink), 2 - DOWN (downlink) (optional)"
                            },
                            language: {
                                type: "string",
                                description: "Language: CN/EN (default: CN)",
                                default: "CN"
                            },
                            page_num: {
                                type: "number",
                                description: "Page number (default: 1)",
                                default: 1
                            },
                            page_size: {
                                type: "number",
                                description: "Page size (default: 10)",
                                default: 10
                            },
                            send_status: {
                                type: "number",
                                description: "Send status: 0 - Not sent; 1 - Sent; -1 - Send failed (optional)"
                            }
                        },
                        required: ["product_key", "device_key"]
                    }
                },
                {
                    name: "get_device_event_history",
                    description: "Query historical device events and alerts",
                    inputSchema: {
                        type: "object",
                        properties: {
                            product_key: {
                                type: "string",
                                description: "Product key"
                            },
                            device_key: {
                                type: "string",
                                description: "Device key"
                            },
                            device_id: {
                                type: "number",
                                description: "Device ID (optional, takes precedence over productKey/deviceKey)"
                            },
                            begin_date_timp: {
                                type: "number",
                                description: "Start time (timestamp in milliseconds, optional)"
                            },
                            end_date_timp: {
                                type: "number",
                                description: "End time (timestamp in milliseconds, optional)"
                            },
                            event_type: {
                                type: "string",
                                description: "Event type (Offline:0, Online:1, Reconnect:2, Information:3, Alert:4, Fault:5, Reset:6, optional)"
                            },
                            language: {
                                type: "string",
                                description: "Language: CN/EN (default: CN)",
                                default: "CN"
                            },
                            page_num: {
                                type: "number",
                                description: "Page number (default: 1)",
                                default: 1
                            },
                            page_size: {
                                type: "number",
                                description: "Page size (default: 10)",
                                default: 10
                            }
                        },
                        required: ["product_key", "device_key"]
                    }
                },
                {
                    name: "health_check",
                    description: "Check MCP server health and API connectivity",
                    inputSchema: {
                        type: "object",
                        properties: {}
                    }
                }
            ],
        }));
        this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
            const { name, arguments: args } = request.params;
            try {
                switch (name) {
                    case "list_products_paginated": {
                        const { cursor } = args;
                        const result = await listProductsPaginated(this.env, cursor, 15);
                        if (!result.data || result.data.length === 0) {
                            return {
                                content: [{ type: "text", text: "No products found in your account." }]
                            };
                        }
                        const productList = [`Product list (page results: ${result.data.length} products):`, "=".repeat(60)];
                        result.data.forEach((product, i) => {
                            const createTime = formatTimestampWithTimezone(product.createTime);
                            const updateTime = formatTimestampWithTimezone(product.updateTime);
                            const productInfo = `
${i + 1}. ${product.productName || 'Unknown'}
   Product Key: ${product.productKey || 'N/A'}
   Access Type: ${formatAccessType(product.accessType)} (${product.accessType})
   Network Way: ${formatNetworkWay(product.netWay)} (${product.netWay})
   Data Format: ${formatDataFmt(product.dataFmt)} (${product.dataFmt})
   Connect Platform: ${product.connectPlatform || 'N/A'}
   Created Time: ${createTime}
   Updated Time: ${updateTime}`;
                            productList.push(productInfo);
                        });
                        if (result.nextCursor) {
                            productList.push("");
                            productList.push(`📄 More products available. Use cursor: ${result.nextCursor}`);
                            productList.push("Call this tool again with the cursor parameter to get the next page.");
                        }
                        else {
                            productList.push("");
                            productList.push("✅ End of product list.");
                        }
                        return {
                            content: [{ type: "text", text: productList.join("\n") }]
                        };
                    }
                    case "list_products_detailed": {
                        const { page_size = 100 } = args;
                        const products = await listProducts(this.env, page_size);
                        if (!products || products.length === 0) {
                            return {
                                content: [{ type: "text", text: "No products found in your account." }]
                            };
                        }
                        const productList = [`Detailed Product List (total: ${products.length} products):`, "=".repeat(80)];
                        products.forEach((product, i) => {
                            const createTime = formatTimestampWithTimezone(product.createTime);
                            const updateTime = formatTimestampWithTimezone(product.updateTime);
                            const productInfo = `
${i + 1}. ${product.productName || 'Unknown'}
   Product Key: ${product.productKey || 'N/A'}
   Access Type: ${formatAccessType(product.accessType)} (${product.accessType})
   Network Way: ${formatNetworkWay(product.netWay)} (${product.netWay})
   Data Format: ${formatDataFmt(product.dataFmt)} (${product.dataFmt})
   Connect Platform: ${product.connectPlatform || 'N/A'}
   Created Time: ${createTime}
   Updated Time: ${updateTime}
   Raw Data: ${JSON.stringify(product)}`;
                            productList.push(productInfo);
                        });
                        return {
                            content: [{ type: "text", text: productList.join("\n") }]
                        };
                    }
                    case "list_devices_paginated": {
                        const { product_key, cursor } = args;
                        const result = await listDevicesPaginated(this.env, product_key, cursor, 15);
                        if (!result.data || result.data.length === 0) {
                            return {
                                content: [{ type: "text", text: `No devices found for product key: ${product_key}` }]
                            };
                        }
                        const deviceList = [`Device list for product ${product_key} (page results: ${result.data.length} devices):`, "=".repeat(60)];
                        result.data.forEach((device, i) => {
                            const deviceInfo = `
${i + 1}. ${device.deviceName || 'Unknown'}
   Device Key: ${device.deviceKey || 'N/A'}
   Product Key: ${device.productKey || 'N/A'}
   Serial Number: ${device.sn || 'N/A'}
   Status: ${device.deviceStatus === 1 ? 'Online' : 'Offline'} (${device.deviceStatus})
   Activated: ${device.isActived === 1 ? '✓' : '✗'} (${device.isActived})
   Virtual Device: ${device.isVirtual === 1 ? 'Yes' : 'No'} (${device.isVirtual})
   Verification Status: ${device.isVerified === 1 ? 'Verified' : 'Not Verified'} (${device.isVerified})
   Auth Mode: ${formatAuthMode(device.authMode)} (${device.authMode})
   Data Format: ${formatDataFmt(device.dataFmt)} (${device.dataFmt})
   Created Time: ${formatTimestampWithTimezone(device.createTime)}
   Activated Time: ${formatTimestampWithTimezone(device.activedTime)}
   Last Update: ${formatTimestampWithTimezone(device.updateTime)}`;
                            deviceList.push(deviceInfo);
                        });
                        if (result.nextCursor) {
                            deviceList.push("");
                            deviceList.push(`📄 More devices available. Use cursor: ${result.nextCursor}`);
                            deviceList.push("Call this tool again with the cursor parameter to get the next page.");
                        }
                        else {
                            deviceList.push("");
                            deviceList.push("✅ End of device list.");
                        }
                        return {
                            content: [{ type: "text", text: deviceList.join("\n") }]
                        };
                    }
                    case "get_device_details": {
                        const { product_key, device_key } = args;
                        const deviceDetail = await getDeviceDetail(this.env, product_key, device_key);
                        const deviceResources = await queryDeviceResources(this.env, product_key, device_key).catch(() => ({}));
                        let deviceInfo = `
Device Detailed Information (Enhanced Detail API):
==========================================
Basic Information:
Device Name: ${deviceDetail.deviceName || 'N/A'}
Device Key: ${deviceDetail.deviceKey || 'N/A'}
Serial Number: ${deviceDetail.sn || 'N/A'}
Product Key: ${deviceDetail.productKey || 'N/A'}

Status Information:
Device Status: ${deviceDetail.deviceStatus || 'N/A'} (${deviceDetail.deviceStatus === 1 ? '🟢 Online' : '🔴 Offline'})
Activation Status: ${deviceDetail.isActived === 1 ? 'Activated' : 'Not Activated'}
Verification Status: ${deviceDetail.isVerified === 1 ? 'Verified' : 'Not Verified'}
Virtual Device: ${deviceDetail.isVirtual === 1 ? 'Yes' : 'No'}

Time Information (UTC and UTC+8 timezone):
Created Time: ${deviceDetail.formattedCreateTime || 'N/A'}
Activated Time: ${deviceDetail.formattedActivedTime || 'N/A'}
First Connection: ${deviceDetail.formattedFirstConnTime || 'N/A'}
Last Connection: ${deviceDetail.formattedLastConnTime || 'N/A'}
Last Offline: ${deviceDetail.formattedLastOfflineTime || 'N/A'}
Data Update: ${deviceDetail.formattedUpdateTime || 'N/A'}

Technical Parameters:
Data Format: ${deviceDetail.dataFmt || 'N/A'} (${deviceDetail.dataFmt === 3 ? 'Thing Model' : 'Transparent Transmission'})
Auth Mode: ${deviceDetail.authMode || 'N/A'} (${formatAuthMode(deviceDetail.authMode)})`;
                        if (deviceResources && Object.keys(deviceResources).length > 0) {
                            deviceInfo += `

Resource Information:
ICCID: ${deviceResources.iccId || 'N/A'}
Phone Number: ${deviceResources.phoneNum || 'N/A'}
SIM Number: ${deviceResources.simNum || 'N/A'}
Battery Level: ${deviceResources.battery || 'N/A'}
Signal Strength: ${deviceResources.signalStrength || 'N/A'}
Firmware Version: ${deviceResources.version || 'N/A'}
Voltage: ${deviceResources.voltage || 'N/A'}`;
                        }
                        else {
                            deviceInfo += `

Resource Information:
Unable to retrieve device resource information.`;
                        }
                        return {
                            content: [{ type: "text", text: deviceInfo }]
                        };
                    }
                    case "get_product_definition": {
                        const { product_key } = args;
                        const tslJson = await getProductTslJson(this.env, product_key);
                        return {
                            content: [{ type: "text", text: JSON.stringify(tslJson, null, 2) }]
                        };
                    }
                    case "get_product_thing_model": {
                        const { product_id, product_key, language = 'CN' } = args;
                        const thingModel = await getProductThingModel(this.env, product_id, product_key, language);
                        return {
                            content: [{ type: "text", text: JSON.stringify(thingModel, null, 2) }]
                        };
                    }
                    case "fan_switch": {
                        const { product_key, device_key, on_off } = args;
                        const result = await fan_switch(this.env, product_key, device_key, on_off);
                        return {
                            content: [{ type: "text", text: result }]
                        };
                    }
                    case "set_fan_mode": {
                        const { product_key, device_key, mode } = args;
                        const result = await fanMode(this.env, product_key, device_key, mode);
                        return {
                            content: [{ type: "text", text: result }]
                        };
                    }
                    case "buzzer_switch": {
                        const { product_key, device_key, on_off } = args;
                        const result = await buzzerSwitch(this.env, product_key, device_key, on_off);
                        return {
                            content: [{ type: "text", text: result }]
                        };
                    }
                    case "query_device_location": {
                        const { product_key, device_key, device_id, language = 'CN', include_raw_data = false } = args;
                        const locationData = await queryDeviceLocation(this.env, product_key, device_key, device_id, language);
                        const formattedInfo = [
                            "📍 Device Location Information",
                            "=".repeat(40),
                            `Device Key: ${locationData.deviceKey || 'N/A'}`,
                            `Product Key: ${locationData.productKey || 'N/A'}`,
                            `Location Time: ${locationData.formattedLocateTime || 'N/A'}`,
                            `Location Status: ${locationData.locateStatus || 'N/A'}`
                        ];
                        if (locationData.wgsLat && locationData.wgsLng) {
                            formattedInfo.push(`🌍 WGS84 Coordinates: ${locationData.wgsLat}, ${locationData.wgsLng}`);
                            formattedInfo.push(`🗺️  Map Link: https://www.google.com/maps?q=${locationData.wgsLat},${locationData.wgsLng}`);
                        }
                        if (locationData.gcjLat && locationData.gcjLng) {
                            formattedInfo.push(`🇨🇳 GCJ02 Coordinates: ${locationData.gcjLat}, ${locationData.gcjLng}`);
                        }
                        if (locationData.accuracy) {
                            formattedInfo.push(`📏 Accuracy: ${locationData.accuracy}m`);
                        }
                        if (include_raw_data) {
                            formattedInfo.push("");
                            formattedInfo.push("📋 Raw API Response:");
                            formattedInfo.push("=".repeat(20));
                            formattedInfo.push(JSON.stringify(locationData, null, 2));
                        }
                        return {
                            content: [{ type: "text", text: formattedInfo.join('\n') }]
                        };
                    }
                    case "query_device_resources": {
                        const { product_key, device_key, language = 'CN' } = args;
                        const resources = await queryDeviceResources(this.env, product_key, device_key, language);
                        if (!resources || Object.keys(resources).length === 0) {
                            return {
                                content: [{ type: "text", text: "No device resources found or an error occurred." }]
                            };
                        }
                        const formattedOutput = [
                            "Device Resource Information:",
                            "=".repeat(20)
                        ];
                        Object.entries(resources).forEach(([key, value]) => {
                            formattedOutput.push(`${key}: ${value}`);
                        });
                        return {
                            content: [{ type: "text", text: formattedOutput.join('\n') }]
                        };
                    }
                    case "read_device_shadow_data": {
                        const { product_key, device_key, properties, cache_time = 600, is_cache = false, is_cover = false, qos = 1, language = 'CN' } = args;
                        const result = await readDeviceData(this.env, product_key, device_key, properties, {
                            cacheTime: cache_time,
                            isCache: is_cache,
                            isCover: is_cover,
                            qos,
                            language
                        });
                        if (!result || result.length === 0) {
                            return {
                                content: [{ type: "text", text: "No data returned from device shadow read request." }]
                            };
                        }
                        const formattedOutput = [
                            `Device Shadow Data Read Result:`,
                            "=".repeat(40),
                            `Product Key: ${product_key}`,
                            `Device Key: ${device_key}`,
                            `Properties Requested: ${JSON.stringify(properties)}`,
                            "",
                            "Response Data:"
                        ];
                        result.forEach((item, index) => {
                            formattedOutput.push(`${index + 1}. Device Response:`);
                            formattedOutput.push(`   Code: ${item.code}`);
                            formattedOutput.push(`   Product Key: ${item.productKey}`);
                            formattedOutput.push(`   Device Key: ${item.deviceKey}`);
                            formattedOutput.push(`   Ticket: ${item.ticket || 'N/A'}`);
                            formattedOutput.push(`   Message: ${item.message || 'N/A'}`);
                            formattedOutput.push(`   Raw Data: ${JSON.stringify(item)}`);
                        });
                        return {
                            content: [{ type: "text", text: formattedOutput.join('\n') }]
                        };
                    }
                    case "read_device_properties": {
                        const { product_key, device_key, properties } = args;
                        let propertiesToRead = properties;
                        // If no properties specified, try to get from TSL definition
                        if (!propertiesToRead || propertiesToRead.length === 0) {
                            try {
                                const tslDefinition = await getProductTslJson(this.env, product_key);
                                if (tslDefinition && tslDefinition.properties) {
                                    propertiesToRead = tslDefinition.properties.map((prop) => prop.code || prop.name).filter(Boolean);
                                }
                            }
                            catch (tslError) {
                                if (process.env.NODE_ENV === 'development') {
                                    console.warn('Failed to get TSL definition, using empty properties array:', tslError);
                                }
                                propertiesToRead = [];
                            }
                        }
                        if (!propertiesToRead || propertiesToRead.length === 0) {
                            return {
                                content: [{
                                        type: "text",
                                        text: "No properties specified and unable to auto-detect from TSL definition. Please specify properties to read."
                                    }]
                            };
                        }
                        const result = await readDeviceData(this.env, product_key, device_key, propertiesToRead, {
                            isCache: false,
                            isCover: false,
                            qos: 1
                        });
                        const formattedOutput = [
                            `Device Properties Read:`,
                            "=".repeat(30),
                            `Device: ${device_key}`,
                            `Properties: ${propertiesToRead.join(', ')}`,
                            "",
                            "Result:",
                            JSON.stringify(result, null, 2)
                        ];
                        return {
                            content: [{ type: "text", text: formattedOutput.join('\n') }]
                        };
                    }
                    case "get_device_data_history": {
                        const { product_key, device_key, device_id, begin_date_timp, end_date_timp, direction, language = 'CN', page_num = 1, page_size = 10, send_status } = args;
                        // Set intelligent defaults for better data retrieval
                        let finalDirection = direction;
                        let finalBeginDateTimp = begin_date_timp;
                        let finalEndDateTimp = end_date_timp;
                        // If no direction specified, default to uplink (device to platform)
                        if (finalDirection === undefined) {
                            finalDirection = 1;
                        }
                        // If no time range specified, use last 7 days for better data coverage
                        if (!finalBeginDateTimp || !finalEndDateTimp) {
                            const now = Date.now();
                            finalEndDateTimp = finalEndDateTimp || now;
                            finalBeginDateTimp = finalBeginDateTimp || (now - (7 * 24 * 60 * 60 * 1000));
                        }
                        const historyData = await queryDeviceDataHistory(this.env, product_key, device_key, {
                            deviceId: device_id,
                            beginDateTimp: finalBeginDateTimp,
                            endDateTimp: finalEndDateTimp,
                            direction: finalDirection,
                            language,
                            pageNum: page_num,
                            pageSize: page_size,
                            sendStatus: send_status
                        });
                        if (!historyData || typeof historyData !== 'object') {
                            return {
                                content: [{ type: "text", text: `Error: Unexpected response format from API: ${String(historyData)}` }]
                            };
                        }
                        // Debug: Add full API response for troubleshooting
                        const debugInfo = [
                            `🔍 Debug Information:`,
                            `Raw API Response: ${JSON.stringify(historyData, null, 2)}`,
                            `Response keys: ${Object.keys(historyData).join(', ')}`,
                            `Data field type: ${typeof historyData.data}`,
                            `Data field value: ${JSON.stringify(historyData.data)}`,
                            `-------------------------------------------------------------------`
                        ];
                        const dataEntries = historyData.data || [];
                        // Handle pagination info - support both direct values and object format
                        const currentPageNum = typeof historyData.pageNum === 'object' ?
                            historyData.pageNum?.value || page_num : historyData.pageNum || page_num;
                        const itemsPerPage = typeof historyData.pageSize === 'object' ?
                            historyData.pageSize?.value || page_size : historyData.pageSize || page_size;
                        const totalPages = typeof historyData.pages === 'object' ?
                            historyData.pages?.value || 'N/A' : historyData.pages || 'N/A';
                        const totalItems = typeof historyData.total === 'object' ?
                            historyData.total?.value || 'N/A' : historyData.total || 'N/A';
                        const output = [
                            `Device Historical Data Records (Device: ${device_key}, Product: ${product_key})`,
                            `===================================================================`,
                            `Pagination Info: Page ${currentPageNum} / Total ${totalPages} pages (${itemsPerPage} items per page, Total ${totalItems} items)`,
                            `-------------------------------------------------------------------`
                        ];
                        if (!dataEntries || dataEntries.length === 0) {
                            output.push("No historical data found for the given criteria.");
                            return {
                                content: [{ type: "text", text: output.join('\n') }]
                            };
                        }
                        dataEntries.forEach((entry, i) => {
                            const directionStr = entry.direction === 1 ? "Uplink" :
                                entry.direction === 2 ? "Downlink" :
                                    `Unknown (${entry.direction})`;
                            const sendStatusStr = entry.sendStatus === 0 ? "Not Sent" :
                                entry.sendStatus === 1 ? "Sent" :
                                    entry.sendStatus === -1 ? "Send Failed" :
                                        `Unknown (${entry.sendStatus})`;
                            // Format timestamps
                            const createTime = formatTimestampWithTimezone(entry.createTime);
                            const sendTime = formatTimestampWithTimezone(entry.sendTime);
                            const updateTime = formatTimestampWithTimezone(entry.updateTime);
                            output.push(`\nRecord #${i + 1}:`);
                            output.push(`  ID: ${entry.id || 'N/A'}`);
                            output.push(`  Direction: ${directionStr}`);
                            output.push(`  Message Type: ${entry.msgType || 'N/A'}`);
                            output.push(`  Data Type: ${entry.dataType || 'N/A'}`);
                            output.push(`  Created Time: ${createTime}`);
                            output.push(`  Send Time: ${sendTime}`);
                            output.push(`  Update Time: ${updateTime}`);
                            output.push(`  Send Status: ${sendStatusStr}`);
                            output.push(`  Raw Data (Base64): ${entry.data || 'N/A'}`);
                            output.push(`  Thing Model Data (JSON): ${entry.thingModelData || entry.dmData || 'N/A'}`);
                            output.push(`  Ticket: ${entry.ticket || 'N/A'}`);
                            output.push(`  Source Type: ${entry.sourceType || 'N/A'}`);
                            output.push(`  Extended Data: ${JSON.stringify(entry.extData || {})}`);
                        });
                        return {
                            content: [{ type: "text", text: output.join('\n') }]
                        };
                    }
                    case "get_device_event_history": {
                        const { product_key, device_key, device_id, begin_date_timp, end_date_timp, event_type, language = 'CN', page_num = 1, page_size = 10 } = args;
                        const eventHistoryData = await queryDeviceEventHistory(this.env, product_key, device_key, {
                            deviceId: device_id,
                            beginDateTimp: begin_date_timp,
                            endDateTimp: end_date_timp,
                            eventType: event_type,
                            language,
                            pageNum: page_num,
                            pageSize: page_size
                        });
                        if (!eventHistoryData || typeof eventHistoryData !== 'object') {
                            return {
                                content: [{ type: "text", text: `Error: Unexpected response format from API: ${String(eventHistoryData)}` }]
                            };
                        }
                        const dataEntries = eventHistoryData.data || [];
                        // Handle pagination info - support both direct values and object format
                        const currentPageNum = typeof eventHistoryData.pageNum === 'object' ?
                            eventHistoryData.pageNum?.value || page_num : eventHistoryData.pageNum || page_num;
                        const itemsPerPage = typeof eventHistoryData.pageSize === 'object' ?
                            eventHistoryData.pageSize?.value || page_size : eventHistoryData.pageSize || page_size;
                        const totalPages = typeof eventHistoryData.pages === 'object' ?
                            eventHistoryData.pages?.value || 'N/A' : eventHistoryData.pages || 'N/A';
                        const totalItems = typeof eventHistoryData.total === 'object' ?
                            eventHistoryData.total?.value || 'N/A' : eventHistoryData.total || 'N/A';
                        // Event type mapping
                        const eventTypeMap = {
                            "0": "Offline",
                            "1": "Online",
                            "2": "Reconnect",
                            "3": "Information",
                            "4": "Alert",
                            "5": "Fault",
                            "6": "Reset"
                        };
                        const output = [
                            `Device Historical Event Records (Device: ${device_key}, Product: ${product_key})`,
                            `===================================================================`,
                            `Pagination Info: Page ${currentPageNum} / Total ${totalPages} pages (${itemsPerPage} items per page, Total ${totalItems} items)`,
                            `-------------------------------------------------------------------`
                        ];
                        if (!dataEntries || dataEntries.length === 0) {
                            output.push("No historical event data found for the given criteria.");
                            return {
                                content: [{ type: "text", text: output.join('\n') }]
                            };
                        }
                        dataEntries.forEach((entry, i) => {
                            const evtTypeCode = entry.eventType || 'N/A';
                            const evtTypeStr = eventTypeMap[String(evtTypeCode)] || `Unknown Type (${evtTypeCode})`;
                            // Format occurrence time
                            const occurrenceTime = formatTimestampWithTimezone(entry.createTime);
                            output.push(`\nEvent #${i + 1}:`);
                            output.push(`  ID: ${entry.id || 'N/A'}`);
                            output.push(`  Event Type: ${evtTypeStr}`);
                            output.push(`  Event Code: ${entry.eventCode || 'N/A'}`);
                            output.push(`  Event Name: ${entry.eventName || 'N/A'}`);
                            output.push(`  Occurrence Time: ${occurrenceTime}`);
                            output.push(`  Output Parameters: ${entry.outputData || 'N/A'}`);
                            output.push(`  AB ID: ${entry.abId || 'N/A'}`);
                            output.push(`  Packet ID: ${entry.packetId || 'N/A'}`);
                            output.push(`  Ticket: ${entry.ticket || 'N/A'}`);
                            output.push(`  Extended Data: ${JSON.stringify(entry.extData || {})}`);
                        });
                        return {
                            content: [{ type: "text", text: output.join('\n') }]
                        };
                    }
                    case "health_check": {
                        try {
                            // Debug environment variables
                            const envDebug = {
                                BASE_URL: this.env.BASE_URL ? `${this.env.BASE_URL.substring(0, 20)}...` : 'MISSING',
                                ACCESS_KEY: this.env.ACCESS_KEY ? `${this.env.ACCESS_KEY.substring(0, 8)}...` : 'MISSING',
                                ACCESS_SECRET: this.env.ACCESS_SECRET ? '***PRESENT***' : 'MISSING'
                            };
                            if (process.env.NODE_ENV === 'development') {
                                console.log('Health check - Environment variables:', envDebug);
                            }
                            if (!this.env.BASE_URL || !this.env.ACCESS_KEY || !this.env.ACCESS_SECRET) {
                                return {
                                    content: [{
                                            type: "text",
                                            text: `IoT MCP Server configuration error. Environment variables status: ${JSON.stringify(envDebug)}`
                                        }]
                                };
                            }
                            const token = await getAccessToken(this.env);
                            if (token) {
                                return {
                                    content: [{
                                            type: "text",
                                            text: `IoT MCP Server is healthy and ready to serve requests. Connected to: ${this.env.BASE_URL}`
                                        }]
                                };
                            }
                            else {
                                return {
                                    content: [{ type: "text", text: "IoT MCP Server has authentication issues" }]
                                };
                            }
                        }
                        catch (error) {
                            const envStatus = {
                                BASE_URL: !!this.env?.BASE_URL,
                                ACCESS_KEY: !!this.env?.ACCESS_KEY,
                                ACCESS_SECRET: !!this.env?.ACCESS_SECRET
                            };
                            return {
                                content: [{
                                        type: "text",
                                        text: `IoT MCP Server health check failed: ${error instanceof Error ? error.message : String(error)}. Env status: ${JSON.stringify(envStatus)}`
                                    }]
                            };
                        }
                    }
                    default:
                        throw new Error(`Unknown tool: ${name}`);
                }
            }
            catch (error) {
                return {
                    content: [{ type: "text", text: `Error: ${error instanceof Error ? error.message : String(error)}` }]
                };
            }
        });
    }
    async run() {
        const transport = new StdioServerTransport();
        await this.server.connect(transport);
        if (process.env.NODE_ENV === 'development') {
            console.error("Acceleronix IoT Local MCP Server running on stdio");
        }
    }
}
