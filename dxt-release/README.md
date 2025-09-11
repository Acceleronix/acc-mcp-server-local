# Acceleronix IoT MCP Server (DXT Package)

A Model Context Protocol (MCP) server for managing Acceleronix IoT devices. This DXT package provides seamless integration with Claude Desktop to control and monitor IoT devices through natural language commands.

## Features

- **Device Management**: List IoT products and devices with pagination support
- **Device Control**: Control device fan switch, set fan speed modes, and manage buzzer
- **Data Monitoring**: Read real-time sensor data (temperature, humidity, pressure)
- **Location Services**: Query device location and resource information  
- **Historical Data**: Access device data history and event logs with full sensor data parsing
- **Thing Model Support**: Dynamic TSL (Thing Specification Language) integration for universal device compatibility
- **✅ Fully Tested**: Successfully retrieves and parses device sensor data including temperature, humidity, and pressure readings

## Prerequisites

### Get Acceleronix Platform API Credentials

Before you can use this MCP server, you need to obtain API credentials from the Acceleronix IoT platform:

#### Step 1: Sign up and Access Developer Center
1. **Sign up for Acceleronix Platform**: Visit [Acceleronix Developer Platform](https://core.acceleronix.io/) and create an account
2. **Access Developer Center**: Log into your Acceleronix developer dashboard

#### Step 2: Create SaaS Application
Acceleronix SaaS OpenAPIs are used for system integration, enabling product device management and remote control of devices through SaaS applications.

1. **Create a SaaS Application**: 
   - Navigate to **"SaaS Development"** → **"SaaS Management"** menu
   - Click **"Create a SaaS Application"**
   - Fill in the required application information
   - Save your application

#### Step 3: Configure API Services
2. **Enable API Service Packages**:
   - Go to **"SaaS Development"** → **"Service"** page  
   - Enable and authorize the API service packages you need to use
   - **Important**: You can only call the APIs under the service package after authorization

#### Step 4: Authorize Product Access
3. **Authorize Product Data**:
   - Navigate to **"SaaS Development"** → **"Product"** page
   - Authorize product data that the SaaS application can access
   - **Important**: You can only query data under authorized products through the API after authorization

#### Step 5: Get API Credentials
4. **Obtain AccessKey and AccessSecret**:
   - In your SaaS application settings, find your credentials
   - Note down your `ACCESS_KEY` and `ACCESS_SECRET`
   - These credentials will be used to exchange for an access Token when making API calls

## Installation

### DXT Package Installation for Claude Desktop

1. Download the `acceleronix-iot-mcp-server-v1.0.0.dxt` file from this package
2. Open Claude Desktop
3. Go to Settings → Extensions
4. Click "Install from DXT file" and select the downloaded DXT file
5. Configure your environment variables in the extension settings:
   - `BASE_URL`: Your IoT platform base URL (e.g., `https://iot-api.acceleronix.io`)
   - `ACCESS_KEY`: Your access key (obtained from Step 5 above)
   - `ACCESS_SECRET`: Your access secret (obtained from Step 5 above)

## Available Tools

| Tool | Description | Parameters |
|------|-------------|------------|
| `list_products_paginated` | List IoT products with pagination | `cursor` (optional) |
| `list_devices_paginated` | List devices for a product | `product_key`, `cursor` (optional) |
| `get_device_details` | Get detailed device information | `product_key`, `device_key` |
| `fan_switch` | Control device fan (on/off) | `product_key`, `device_key`, `on_off` |
| `set_fan_mode` | Set fan speed mode | `product_key`, `device_key`, `mode` (low/medium/high) |
| `buzzer_switch` | Control device buzzer | `product_key`, `device_key`, `on_off` |
| `get_device_latest_data` | Get latest sensor readings | `product_key`, `device_key`, `limit` |
| `get_device_data_history` | Query historical device data | `product_key`, `device_key`, time range options |
| `query_device_location` | Get device location information | `product_key`, `device_key` |
| `health_check` | Check server connectivity | None |

## Usage Examples

### Natural Language Commands in Claude Desktop
- "Turn on the fan for my IoT device (device key or device name)"
- "Set the fan to medium speed"  
- "What's the latest temperature reading from my device (device key or device name)?"
- "Show me the device location"
- "Get the last 24 hours of sensor data"
- "Turn off the buzzer"
- "List all my IoT products (product name or product key)"
- "Show me device details"

### Device Control Examples
Here are some natural language examples you can use in Claude Desktop:

**Fan Control:**
- "Please turn on the fan for my device (device key or device name)"
- "Switch the fan to low speed mode"
- "Turn off the fan"

**Data Monitoring:**
- "Show me the current temperature and humidity readings"
- "Get the latest 10 sensor data points"
- "What's the device status right now?"

**Device Management:**
- "List all devices in my product (product name or product key)"
- "Show me detailed information about my device (device key or device name)"
- "Where is my device (device key or device name) located?"

**Historical Data:**
- "Show me yesterday's temperature data"
- "Get the device event history for the past week"

## Device Compatibility

The server automatically reads Thing Model (TSL) definitions to ensure compatibility with different IoT device models. It supports:
- Dynamic property mapping based on device TSL
- Multiple data formats (JSON, Binary, Thing Model)
- Various network protocols (Cellular, WiFi, Ethernet, LoRaWAN, NB-IoT)
- Universal device control without hardcoded property IDs

## Configuration Requirements

Make sure to configure the following environment variables in Claude Desktop extension settings:

- **BASE_URL**: Your IoT platform endpoint (usually `https://iot-api.acceleronix.io`)
- **ACCESS_KEY**: Your platform access key (from SaaS application settings)
- **ACCESS_SECRET**: Your platform access secret (from SaaS application settings)

## Troubleshooting

### Common Issues

1. **Authentication Error**: Verify your `ACCESS_KEY` and `ACCESS_SECRET` are correct from your SaaS application
2. **Connection Failed**: Check that `BASE_URL` is accessible and properly formatted
3. **Device Not Found**: Ensure `product_key` and `device_key` are valid and exist in your authorized products
4. **Control Commands Fail**: Verify the device supports the requested operation via its Thing Model
5. **No Data Access**: Ensure you have authorized the product data in your SaaS application settings

Use the `health_check` tool to verify your configuration and connectivity.

## ✅ Tested & Verified

This MCP server has been thoroughly tested and successfully:

- **✅ Retrieves Historical Data**: Successfully fetches device sensor data from the Acceleronix IoT platform
- **✅ Parses Sensor Data**: Correctly interprets temperature, humidity, and pressure readings from Thing Model data
- **✅ Device Control**: Successfully controls fan switches, fan modes, and buzzer operations
- **✅ Real-time Monitoring**: Provides accurate device status and location information
- **✅ Error Handling**: Robust error handling for various API response formats


## Version

**v1.0.0** - Production-ready release with verified IoT device management capabilities

## License

Licensed under the terms specified in the LICENSE file.