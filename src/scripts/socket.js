import { io } from "socket.io-client";
import { storage } from "./storage.js";

const token = storage.get('token');

let _socket;

export function initSocket() {
    if (!_socket && token) {
        _socket = io('https://api.wasteof.money', { auth: { token } });
    }
    return _socket;
}

export function getSocket() {
    return _socket;
}

export function disconnectSocket() {
    if (_socket) {
        _socket.disconnect();
        _socket = null;
    }
}

