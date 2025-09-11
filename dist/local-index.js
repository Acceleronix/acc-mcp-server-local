#!/usr/bin/env node
import { LocalIoTMCPServer } from "./local-iot-server.js";
async function main() {
    // Read environment variables directly from MCP configuration
    const env = {
        BASE_URL: process.env.BASE_URL || "https://iot-api.acceleronix.io",
        ACCESS_KEY: process.env.ACCESS_KEY || "",
        ACCESS_SECRET: process.env.ACCESS_SECRET || ""
    };
    // Validate required environment variables
    if (!env.ACCESS_KEY) {
        console.error("Error: ACCESS_KEY environment variable is required");
        console.error("Please configure it in your MCP server settings:");
        console.error('  "env": {');
        console.error('    "BASE_URL": "https://iot-api.acceleronix.io",');
        console.error('    "ACCESS_KEY": "your_access_key_here",');
        console.error('    "ACCESS_SECRET": "your_access_secret_here"');
        console.error('  }');
        process.exit(1);
    }
    if (!env.ACCESS_SECRET) {
        console.error("Error: ACCESS_SECRET environment variable is required");
        console.error("Please configure it in your MCP server settings:");
        console.error('  "env": {');
        console.error('    "BASE_URL": "https://iot-api.acceleronix.io",');
        console.error('    "ACCESS_KEY": "your_access_key_here",');
        console.error('    "ACCESS_SECRET": "your_access_secret_here"');
        console.error('  }');
        process.exit(1);
    }
    try {
        // Only log to stderr in development mode, not in production MCP usage
        if (process.env.NODE_ENV === 'development') {
            console.error("Starting Acceleronix IoT Local MCP Server...");
            console.error(`BASE_URL: ${env.BASE_URL}`);
            console.error(`ACCESS_KEY: ${env.ACCESS_KEY.substring(0, 8)}...`);
            console.error("ACCESS_SECRET: ***PRESENT***");
        }
        const server = new LocalIoTMCPServer(env);
        await server.run();
    }
    catch (error) {
        if (process.env.NODE_ENV === 'development') {
            console.error("Failed to start server:", error);
        }
        process.exit(1);
    }
}
// Handle graceful shutdown
process.on('SIGINT', () => {
    if (process.env.NODE_ENV === 'development') {
        console.error("Received SIGINT, shutting down gracefully...");
    }
    process.exit(0);
});
process.on('SIGTERM', () => {
    if (process.env.NODE_ENV === 'development') {
        console.error("Received SIGTERM, shutting down gracefully...");
    }
    process.exit(0);
});
main().catch((error) => {
    if (process.env.NODE_ENV === 'development') {
        console.error("Unhandled error:", error);
    }
    process.exit(1);
});
