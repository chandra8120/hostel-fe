import { useEffect, useState } from 'react';
import { API_URL } from '../api.config';
import { api } from '../services/api';

export default function useNoticeSocket(token) {
  const [revision, setRevision] = useState(0);
  const [notice, setNotice] = useState(null);

  useEffect(() => {
    setNotice(null);
    if (!token || typeof WebSocket === 'undefined') return;

    const url = new URL(API_URL + '/portal/notice-socket', window.location.origin);
    url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
    let socket, retryTimer, preview, stopped = false;
    let retryDelay = 1000;

    function connect() {
      socket = new WebSocket(url);
      socket.addEventListener('open', () => socket.send(JSON.stringify({ token })));
      socket.addEventListener('message', event => {
        if (stopped) return;
        let message;
        try { message = JSON.parse(event.data); } catch { return; }
        if (!message) return;
        const { type, id } = message;
        if (type === 'ready') retryDelay = 1000;
        if (type === 'ready' || type === 'notice:published' || type === 'notice:removed') {
          setRevision(value => value + 1);
        }
        if (type === 'notice:removed') {
          if (preview?.id === id) preview.controller.abort();
          setNotice(current => current?._id === id ? null : current);
        }
        if (type === 'notice:published') {
          preview?.controller.abort();
          const controller = new AbortController();
          preview = { id, controller };
          api('/portal/notices/' + encodeURIComponent(id), { authToken: token, signal: controller.signal })
            .then(record => { if (!controller.signal.aborted) setNotice(record); })
            .catch(() => {});
        }
      });
      socket.addEventListener('close', event => {
        if (stopped || event.code === 1008) return;
        retryTimer = setTimeout(connect, retryDelay);
        retryDelay = Math.min(retryDelay * 2, 30000);
      });
    }

    connect();
    return () => {
      stopped = true;
      clearTimeout(retryTimer);
      preview?.controller.abort();
      socket?.close();
    };
  }, [token]);

  return { revision, notice, dismiss: () => setNotice(null) };
}
