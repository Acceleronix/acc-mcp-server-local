import { IoTEnvironment } from "./local-iot-utils.js";
export declare class LocalIoTMCPServer {
    private server;
    private env;
    constructor(env: IoTEnvironment);
    private setupTools;
    run(): Promise<void>;
}
