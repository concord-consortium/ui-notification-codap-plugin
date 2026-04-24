import React, { useEffect, useRef, useState } from "react";
import {
  codapInterface,
  initializePlugin,
  ClientNotification,
} from "@concord-consortium/codap-plugin-api";
import "./App.css";

const kPluginName = "UI Notification Demo";
const kVersion = "0.0.1";
const kClientId = "ui-notification-demo";
const kInitialDimensions = {
  width: 480,
  height: 640
};
const kMaxNotices = 200;

interface DisplayNotice {
  seq: number;
  receivedAt: number;
  payload: any;
}

type NoticeHandler = (n: ClientNotification) => void;
let activeHandler: NoticeHandler | null = null;
let listenerAttached = false;

function attachNoticeListenerOnce() {
  if (listenerAttached) return;
  listenerAttached = true;
  codapInterface.on("notify", "uiNotificationNotice", (n: ClientNotification) => {
    activeHandler?.(n);
  });
}

export const App = () => {
  const [notices, setNotices] = useState<DisplayNotice[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string>("Initializing…");
  const [expanded, setExpanded] = useState<Set<number>>(new Set());
  const monitorIdRef = useRef<number | null>(null);
  const seqRef = useRef(0);

  const toggleExpanded = (seq: number) => {
    setExpanded(prev => {
      const next = new Set(prev);
      if (next.has(seq)) next.delete(seq); else next.add(seq);
      return next;
    });
  };

  const subscribe = async () => {
    try {
      const result: any = await codapInterface.sendRequest({
        action: "notify",
        resource: "uiNotificationMonitor",
        values: { clientId: kClientId }
      });
      if (result?.success) {
        monitorIdRef.current = result.values?.id ?? null;
        setIsRunning(true);
        setStatusMessage(`Subscribed (monitor id: ${monitorIdRef.current})`);
      } else {
        setStatusMessage(`Subscribe failed: ${JSON.stringify(result?.values ?? result)}`);
      }
    } catch (err) {
      setStatusMessage(`Subscribe error: ${String(err)}`);
    }
  };

  const unsubscribe = async () => {
    const id = monitorIdRef.current;
    if (id == null) {
      setIsRunning(false);
      return;
    }
    try {
      await codapInterface.sendRequest({
        action: "delete",
        resource: `uiNotificationMonitor[${id}]`
      });
    } catch (err) {
      setStatusMessage(`Unsubscribe error: ${String(err)}`);
    }
    monitorIdRef.current = null;
    setIsRunning(false);
    setStatusMessage("Paused");
  };

  useEffect(() => {
    let cancelled = false;

    activeHandler = (notification: ClientNotification) => {
      setNotices(prev => {
        const next: DisplayNotice[] = [{
          seq: ++seqRef.current,
          receivedAt: Date.now(),
          payload: notification.values
        }, ...prev];
        return next.length > kMaxNotices ? next.slice(0, kMaxNotices) : next;
      });
    };
    attachNoticeListenerOnce();

    const run = async () => {
      await initializePlugin({
        pluginName: kPluginName,
        version: kVersion,
        dimensions: kInitialDimensions
      });
      if (cancelled) return;
      if (monitorIdRef.current != null) return;
      await subscribe();
    };

    run();

    return () => {
      cancelled = true;
      activeHandler = null;
      const id = monitorIdRef.current;
      if (id != null) {
        monitorIdRef.current = null;
        codapInterface.sendRequest({
          action: "delete",
          resource: `uiNotificationMonitor[${id}]`
        }).catch(() => { /* ignore */ });
      }
    };
  }, []);

  const handleToggle = async () => {
    if (isRunning) {
      await unsubscribe();
    } else {
      await subscribe();
    }
  };

  const handleClear = () => {
    setNotices([]);
  };

  return (
    <div className="App">
      <header className="header">
        <h1>UI Notification Monitor</h1>
        <div className="status">{statusMessage}</div>
      </header>
      <div className="controls">
        <button
          className={isRunning ? "toggle stop" : "toggle start"}
          onClick={handleToggle}
        >
          {isRunning ? "Stop" : "Continue"}
        </button>
        <button className="clear" onClick={handleClear} disabled={notices.length === 0}>
          Clear
        </button>
        <div className="count">
          {notices.length} notice{notices.length === 1 ? "" : "s"}
        </div>
      </div>
      <div className="notice-list">
        {notices.length === 0
          ? <div className="empty">No notices yet. Interact with CODAP to see UI events here.</div>
          : notices.map(n => {
              const isOpen = expanded.has(n.seq);
              return (
                <div key={n.seq} className={`notice notice-${n.payload?.eventType ?? "unknown"}`}>
                  <button
                    type="button"
                    className="notice-header"
                    aria-expanded={isOpen}
                    onClick={() => toggleExpanded(n.seq)}
                  >
                    <span className="caret">{isOpen ? "▾" : "▸"}</span>
                    <span className="seq">#{n.seq}</span>
                    <span className="event-type">{n.payload?.eventType ?? "?"}</span>
                    {n.payload?.region && <span className="region">{n.payload.region}</span>}
                    {n.payload?.target?.testId && (
                      <span className="testid">{n.payload.target.testId}</span>
                    )}
                    {n.payload?.target?.tourKey && (
                      <span className="tourkey">{n.payload.target.tourKey}</span>
                    )}
                    <span className="time">
                      {new Date(n.receivedAt).toLocaleTimeString()}
                    </span>
                  </button>
                  {isOpen && (
                    <pre className="payload">{JSON.stringify(n.payload, null, 2)}</pre>
                  )}
                </div>
              );
            })
        }
      </div>
    </div>
  );
};
