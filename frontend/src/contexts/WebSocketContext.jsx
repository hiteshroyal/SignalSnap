import { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react';
import { useAuth } from './AuthContext';

export const WebSocketContext = createContext(null);

const WS_URL = import.meta.env.VITE_WS_URL || 'ws://localhost:4000/ws';
const RECONNECT_DELAY = 3000;
const MAX_EVENTS = 100;

export const WebSocketProvider = ({ children }) => {
  const { token, isAuthenticated } = useAuth();
  const wsRef = useRef(null);
  const reconnectTimer = useRef(null);
  const listenersRef = useRef({});

  const [connected, setConnected] = useState(false);
  const [events, setEvents] = useState([]); // Live event feed

  const connect = useCallback(() => {
    if (!isAuthenticated || !token) return;
    if (wsRef.current?.readyState === WebSocket.OPEN) return;

    const wsUrl = `${WS_URL}?token=${token}`;
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      console.log('[SignalSnap WS] ✅ Connected');
      setConnected(true);
      clearTimeout(reconnectTimer.current);
      // Push a synthetic system event so the Live Feed is never blank on first connect
      setEvents((prev) => [
        { id: `system_connected-${Date.now()}`, type: 'system_connected', data: { message: 'WebSocket connected — listening for live signals.' }, ts: Date.now() },
        ...prev.slice(0, MAX_EVENTS - 1),
      ]);
    };

    ws.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data);
        const { type, data, ts } = message;

        // Debug: log every incoming WS event
        console.log(`[SignalSnap WS] 📨 Event: ${type}`, data);

        // Add to live feed
        if (['new_event', 'lead_update', 'score_change', 'lead_enriched', 'lead_assigned', 'system_connected'].includes(type)) {
          setEvents((prev) => [
            { id: `${type}-${ts}`, type, data: data || {}, ts },
            ...prev.slice(0, MAX_EVENTS - 1),
          ]);
        }

        // Call registered listeners
        const listeners = listenersRef.current[type] || [];
        listeners.forEach((fn) => fn(data));

        // Also call wildcard listeners
        const wildcards = listenersRef.current['*'] || [];
        wildcards.forEach((fn) => fn({ type, data, ts }));
      } catch (err) {
        console.error('[SignalSnap WS] Message parse error:', err);
      }
    };

    ws.onclose = (event) => {
      console.log(`[SignalSnap WS] 🔌 Disconnected (code: ${event.code})`);
      setConnected(false);
      wsRef.current = null;

      // Reconnect unless deliberately closed
      if (event.code !== 1000) {
        reconnectTimer.current = setTimeout(connect, RECONNECT_DELAY);
      }
    };

    ws.onerror = () => {
      setConnected(false);
    };
  }, [token, isAuthenticated]);

  useEffect(() => {
    if (isAuthenticated) {
      connect();
    }

    return () => {
      clearTimeout(reconnectTimer.current);
      if (wsRef.current) {
        wsRef.current.close(1000);
      }
    };
  }, [isAuthenticated, connect]);

  /**
   * Subscribe to a specific event type
   * Returns unsubscribe function
   */
  const subscribe = useCallback((eventType, callback) => {
    if (!listenersRef.current[eventType]) {
      listenersRef.current[eventType] = [];
    }
    listenersRef.current[eventType].push(callback);

    return () => {
      listenersRef.current[eventType] = (listenersRef.current[eventType] || []).filter(
        (fn) => fn !== callback
      );
    };
  }, []);

  const clearEvents = useCallback(() => setEvents([]), []);

  return (
    <WebSocketContext.Provider value={{ connected, events, subscribe, clearEvents }}>
      {children}
    </WebSocketContext.Provider>
  );
};

export const useWebSocket = () => {
  const ctx = useContext(WebSocketContext);
  if (!ctx) throw new Error('useWebSocket must be used within WebSocketProvider');
  return ctx;
};
