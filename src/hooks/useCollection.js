import { useEffect, useState, useCallback } from 'react';
import { api } from '../services/api';
export default function useCollection(path) {
  const [state, setState] = useState({
    data: [],
    loading: true,
    error: ''
  });
  const [revision, setRevision] = useState(0);
  const reload = useCallback(() => setRevision(v => v + 1), []);
  useEffect(() => {
    const controller = new AbortController();
    setState({
      data: [],
      loading: true,
      error: ''
    });
    api(path, {
      signal: controller.signal
    }).then(data => {
      if (!Array.isArray(data)) throw new Error('Unexpected server response.');
      if (!controller.signal.aborted) setState({
        data,
        loading: false,
        error: ''
      });
    }).catch(error => {
      if (!controller.signal.aborted) setState({
        data: [],
        loading: false,
        error: error.message
      });
    });
    return () => controller.abort();
  }, [path, revision]);
  return {
    ...state,
    reload
  };
}
