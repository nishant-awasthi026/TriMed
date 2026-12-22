import { Component, lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { api } from './lib/api.js';
import { navigate, usePath } from './lib/router.js';
import { Spinner, ToastProvider } from './ui.jsx';
import Login from './pages/Login.jsx';
import Signup from './pages/Signup.jsx';
import { loadDashboard, loadWelcome } from './lib/chunks.js';

// The dashboard is the biggest part; it loads after login and is prefetched while the password is typed
const Dashboard = lazy(loadDashboard);
const Welcome = lazy(loadWelcome);

export default function App() {
  const path = usePath();
  // undefined = still checking the login cookie, null = not logged in
  const [account, setAccount] = useState(undefined);

  const refresh = useCallback(async () => {
    try {
      const me = await api('/me');
      setAccount(me);
      return me;
    } catch (err) {
      if (err.status === 401) setAccount(null);
      throw err;
    }
  }, []);

  useEffect(() => { refresh().catch(() => {}); }, [refresh]);

  // after login or sign up: load the account and move on in the same render,
  // so the "logged in people leave the login page" rule below does not fire first
  const enter = useCallback(async (next = '/admin') => {
    const me = await api('/me');
    setAccount(me);
    navigate(next, { replace: true });
  }, []);

  const isAuthPage = path === '/admin/login' || path === '/admin/signup';

  // Logged in people skip the login and sign up pages; logged out people go to login
  useEffect(() => {
    if (account && isAuthPage) navigate('/admin', { replace: true });
    if (account === null && !isAuthPage) navigate('/admin/login', { replace: true });
  }, [account, isAuthPage]);

  let screen;
  if (path === '/admin/signup' && account !== undefined && !account) screen = <Signup onDone={enter} />;
  else if (path === '/admin/login' && account !== undefined && !account) screen = <Login onDone={enter} />;
  else if (!account) screen = <Boot />;
  else if (path === '/admin/welcome') screen = <Welcome account={account} />;
  else screen = <Dashboard account={account} refresh={refresh} onLogout={() => setAccount(null)} />;

  return (
    <ToastProvider>
      <LoadGuard>
        <Suspense fallback={<Boot />}>{screen}</Suspense>
      </LoadGuard>
    </ToastProvider>
  );
}

const Boot = () => (
  <div className="min-h-dvh flex items-center justify-center text-primary" aria-busy="true">
    <Spinner className="text-display-sm" />
  </div>
);

// After a new version goes live, old chunk files are gone: offer a reload instead of a blank page
class LoadGuard extends Component {
  state = { failed: false };

  static getDerivedStateFromError() { return { failed: true }; }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="min-h-dvh flex items-center justify-center p-md">
        <div className="card p-lg max-w-md flex flex-col items-center gap-md text-center">
          <h1 className="font-headline text-headline-lg">Please reload the page</h1>
          <p className="text-body-md text-muted">The connection dropped, or a new version is available. Your unsaved medicine changes are kept on this phone.</p>
          <button type="button" onClick={() => location.reload()} className="btn-primary pill">Reload</button>
        </div>
      </div>
    );
  }
}
