import { useEffect, useState, useCallback } from 'react';
import { api } from '../services/api';
export default function useResource(path) {
  const [state, setState] = useState({ data: null, loading: true, error: '' }), [version, setVersion] = useState(0);
  const reload = useCallback(() => setVersion(v => v + 1), []);
  useEffect(() => {
    const controller = new AbortController();
    setState({ data: null, loading: true, error: '' });
    api(path, { signal: controller.signal }).then(data => { if (!controller.signal.aborted) setState({ data, loading: false, error: '' }); }).catch(e => { if (!controller.signal.aborted) setState({ data: null, loading: false, error: e.message }); });
    return () => controller.abort();
  }, [path, version]);
  return { ...state, reload };
}
