import { useCallback, useMemo, useSyncExternalStore, useEffect, useState } from 'react';
import { AuthContext } from './AuthContext';
import { api } from '../services/api';
import { getToken, setToken, clearSession, subscribeSession } from '../services/session';

const getServerToken = () => null;

export function AuthProvider({ children }) {
  const token = useSyncExternalStore(subscribeSession, getToken, getServerToken);
  const [account, setAccount] = useState({ user: null, branches: [] });
  const [branch, setBranch] = useState(sessionStorage.getItem('hostel-branch') || '');
  const [loading, setLoading] = useState(Boolean(token));
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    if (!token) { setAccount({ user: null, branches: [] }); setLoading(false); return; }
    const controller = new AbortController();
    setLoading(true); setError('');
    api('/admin/me', { signal: controller.signal }).then(data => {
      if (controller.signal.aborted) return;
      if (!data?.user || !Array.isArray(data.branches)) throw new Error('Unexpected account response. Please retry.');
      setAccount(data);
      const stored = sessionStorage.getItem('hostel-branch');
      const selected = data.branches.some(b => b._id === stored) ? stored : data.branches[0]?._id || '';
      if (selected) sessionStorage.setItem('hostel-branch', selected);
      else sessionStorage.removeItem('hostel-branch');
      setBranch(selected);
    }).catch(err => { if (!controller.signal.aborted) setError(err.message); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [token, revision]);

  const signIn = useCallback(async credentials => {
    const data = await api('/admin/login', { method: 'POST', body: credentials });
    setToken(data?.token);
  }, []);

  const value = useMemo(() => ({
    isAuthenticated: Boolean(token),
    signIn,
    signOut: clearSession,
    ...account, branch, loading, error,
    reloadAccount: () => setRevision(v => v + 1),
    selectBranch: id => { sessionStorage.setItem('hostel-branch', id); setBranch(id); },
    canManage: ['owner', 'manager'].includes(account.user?.role),
  }), [token, signIn, account, branch, loading, error]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
