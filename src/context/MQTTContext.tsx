import * as Paho from "paho-mqtt";
import React, { createContext, useContext, useEffect, useState } from "react";

const MQTTContext = createContext<any>(null);

type ControlMode = "0" | "1" | "2";
type DeviceStatus = "online" | "offline" | "unknown";

type DeviceTelemetry = {
  pm1: number;
  pm25: number;
  pm10: number;
  temperature: number;
  humidity: number;
  lux: number;
  gasValue: number;
  airQuality: string;
  ionizerOn: boolean;
  wifiRSSI: number;
  rgbColor: string;
  bulbColor: string;
};

type DeviceRecord = {
  deviceId: string;
  name: string;
  status: DeviceStatus;
  telemetry: DeviceTelemetry;
  lightState: boolean;
  lightMode: ControlMode;
  lightBrightness: number;
  ionizerMode: ControlMode;
  lastUpdated: number;
};

// Exported so pages can use the type
export type { DeviceRecord, DeviceTelemetry, ControlMode, DeviceStatus };

const defaultTelemetry = (): DeviceTelemetry => ({
  pm1: 0,
  pm25: 0,
  pm10: 0,
  temperature: 0,
  humidity: 0,
  lux: 0,
  gasValue: 0,
  airQuality: "WAITING...",
  ionizerOn: false,
  wifiRSSI: 0,
  rgbColor: "rgb(0,255,0)",
  bulbColor: "rgb(255,255,255)",
});

const defaultDevice = (deviceId: string): DeviceRecord => ({
  deviceId,
  name: deviceId,
  status: "unknown",
  telemetry: defaultTelemetry(),
  lightState: false,
  lightMode: "2",
  lightBrightness: 0,
  ionizerMode: "2",
  lastUpdated: Date.now(),
});

const normalizeMode = (value: unknown): ControlMode => {
  if (value === 0 || value === "0" || value === "manual_off") return "0";
  if (value === 1 || value === "1" || value === "manual_on") return "1";
  return "2";
};

const normalizeColor = (payload: Record<string, any>): string => {
  if (typeof payload.rgbColor === "string" && payload.rgbColor.trim()) {
    return payload.rgbColor;
  }
  const r = Number(payload.r);
  const g = Number(payload.g);
  const b = Number(payload.b);
  if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) {
    return `rgb(${r},${g},${b})`;
  }
  return "rgb(255,255,255)";
};

const normalizePresencePayload = (payload: unknown): Record<string, any> => {
  if (Array.isArray(payload)) return payload[0] ?? {};
  if (payload && typeof payload === "object") return payload as Record<string, any>;
  return {};
};

export const MQTTProvider = ({ children }: { children: React.ReactNode }) => {
  const [client, setClient] = useState<any>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [devices, setDevices] = useState<Record<string, DeviceRecord>>({});
  const user_id = import.meta.env.VITE_ID;
  const user_pass = import.meta.env.VITE_PASS;
  useEffect(() => {
    const PahoClientCtor = (Paho as any)?.Client ?? (Paho as any)?.MQTT?.Client;
    if (!PahoClientCtor) {
      console.warn("paho-mqtt client constructor unavailable");
      return;
    }

    const c = new PahoClientCtor(
      "882ac8c9acaf45cbb8823720ff4655f3.s1.eu.hivemq.cloud",
      8884,
      `web-${Date.now()}`
    );

    c.connect({
      useSSL: true,
      userName: user_id,
      password: user_pass,
      onSuccess: () => {
        setIsConnected(true);
        // Same + pattern as RN app — not wildcard
        c.subscribe("arrow/aqi/+/status");
        c.subscribe("arrow/aqi/+/telemetry");
        c.subscribe("arrow/aqi/+/light/state");
        c.subscribe("arrow/aqi/+/ionizer/state");
      },
      onFailure: (err: any) => {
        console.error("MQTT connect failed", err);
      },
    });

    c.onConnectionLost = () => {
      setIsConnected(false);
    };

    c.onMessageArrived = (msg: any) => {
      const topicParts: string[] = msg.destinationName.split("/");
      const deviceId = topicParts[2];
      if (!deviceId) return;

      let data: any;
      try {
        data = JSON.parse(msg.payloadString);
      } catch {
        return;
      }

      const topic: string = msg.destinationName;

      setDevices((prev) => {
        const current = prev[deviceId] ?? defaultDevice(deviceId);

        if (topic.endsWith("/status")) {
          const presence = normalizePresencePayload(data);
          const status: DeviceStatus =
            presence.status === "offline" ? "offline" :
            presence.status === "online"  ? "online"  : "unknown";
          return {
            ...prev,
            [deviceId]: {
              ...current,
              name: presence.name ?? current.name,
              status,
              lastUpdated: Date.now(),
            },
          };
        }

        if (topic.endsWith("/telemetry")) {
          return {
            ...prev,
            [deviceId]: {
              ...current,
              telemetry: { ...current.telemetry, ...data },
              lastUpdated: Date.now(),
            },
          };
        }

        if (topic.endsWith("/light/state")) {
          return {
            ...prev,
            [deviceId]: {
              ...current,
              lightState: Boolean(data.lightState),
              lightMode: normalizeMode(data.lightMode),
              lightBrightness: Number.isFinite(Number(data.brightness))
                ? Number(data.brightness)
                : current.lightBrightness,
              telemetry: {
                ...current.telemetry,
                bulbColor: normalizeColor(data),
              },
              lastUpdated: Date.now(),
            },
          };
        }

        if (topic.endsWith("/ionizer/state")) {
          return {
            ...prev,
            [deviceId]: {
              ...current,
              telemetry: {
                ...current.telemetry,
                ionizerOn: Boolean(data.ionizerOn),
              },
              ionizerMode: normalizeMode(data.ionizerMode),
              lastUpdated: Date.now(),
            },
          };
        }

        return prev;
      });
    };

    setClient(c);
    return () => {
      try { c.disconnect(); } catch {}
    };
  }, []);

  // publish helpers exposed to pages
  const publishMode = (deviceId: string, group: "light" | "ionizer", mode: ControlMode) => {
    if (!client) return;
    try {
      const PahoAny = Paho as any;
      const Msg = PahoAny.Message ?? PahoAny.MQTT?.Message;
      const m = new Msg(mode);
      m.destinationName = `arrow/aqi/${deviceId}/${group}/set`;
      m.qos = 1;
      client.send(m);
    } catch (e) {
      console.warn("publish failed", e);
    }
  };

  const publishRaw = (deviceId: string, subtopic: string, payload: string) => {
    if (!client) return;
    try {
      const PahoAny = Paho as any;
      const Msg = PahoAny.Message ?? PahoAny.MQTT?.Message;
      const m = new Msg(payload);
      m.destinationName = `arrow/aqi/${deviceId}/${subtopic}`;
      m.qos = 1;
      client.send(m);
    } catch (e) {
      console.warn("publish failed", e);
    }
  };

  return (
    <MQTTContext.Provider value={{ client, isConnected, devices, publishMode, publishRaw }}>
      {children}
    </MQTTContext.Provider>
  );
};

export const useMQTT = () => useContext(MQTTContext);