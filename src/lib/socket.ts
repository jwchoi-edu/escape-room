import { io, type Socket } from "socket.io-client";

const configuredUrl = import.meta.env.VITE_SERVER_URL?.trim();

export function getServerUrl() {
  return window.location.origin/*
  if (configuredUrl) return configuredUrl;
  if (typeof window === "undefined") return "http://localhost:3001";
  return `${window.location.protocol}//${window.location.hostname}:3001`;*/
}

export function createPlayerSocket(): Socket {
  return io(getServerUrl(), {
    path: '/socket.io',
    transports: ["websocket", "polling"],
    reconnection: true,
    reconnectionAttempts: Infinity,
  });
}

export function createAdminSocket(adminToken: string): Socket {
  return io(getServerUrl(), {
    path: '/socket.io',
    auth: { adminToken },
    transports: ["websocket", "polling"],
    reconnection: true,
    reconnectionAttempts: Infinity,
  });
}
