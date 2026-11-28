import { useEffect, useRef, useState } from 'react';
import { FiBell, FiCalendar, FiCoffee, FiCreditCard, FiFileText, FiGrid, FiHome, FiKey, FiLogOut, FiMessageSquare, FiPhone, FiUser, FiXCircle } from 'react-icons/fi';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import useNoticeSocket from './useNoticeSocket';
import { phoneInput } from '../login/phoneInput';
import { Heading, State, Notice } from '../components/UI';
import { Form, Table, displayDate } from './shared';
import { Receipt } from './Billing';
import { LanguageSelect, useLanguage } from '../context/Language';
const tokenKey = 'hostel-student-token';
const setupKey = 'hostel-student-setup';
const portalTabs = [
  ['overview', 'Overview', FiGrid], ['fees', 'Fees', FiFileText],
  ['payments', 'Payments', FiCreditCard], ['notices', 'Notices', FiBell],
  ['menus', 'Meals', FiCoffee], ['meal-opt-outs', 'Meal opt-outs', FiXCircle],
  ['complaints', 'Complaints', FiMessageSquare], ['leaves', 'Leave', FiCalendar],
];
const sectionTitles = {
  fees: 'Monthly fees', payments: 'Payment history', notices: 'Hostel notices', menus: 'Weekly menu',
  complaints: 'Complaints', 'meal-opt-outs': 'Meal opt-outs', leaves: 'Leave requests',
};
const currency = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 0, maximumFractionDigits: 2 });

function PortalOverview({ student, branch, navigateTo }) {
  const { t } = useLanguage();
  const contactNumber = branch.phone?.replace(/[^+0-9]/g, '');
  return <>
    <section className="panel student-room" aria-label="Room assignment">
      <span className="student-room-icon"><FiHome aria-hidden="true" /></span>
      <div><p>Room assignment</p><h2>{student.name}</h2></div>
      <dl>
        <div><dt>{t('Room')}</dt><dd>{student.roomId?.roomNo ?? '?'}</dd></div>
        <div><dt>{t('Bed')}</dt><dd>{student.bedNo ?? '?'}</dd></div>
      </dl>
    </section>

    <section className="student-balance" aria-labelledby="student-balance-title">
      <div className="student-section-heading">
        <h2 id="student-balance-title">Admission balance</h2>
        <button className="button secondary compact" type="button" onClick={() => navigateTo('fees')}>View monthly fees</button>
      </div>
      <dl className="student-balance-grid">
        {[
          ['Admission due', student.dueAmount], ['Admission fee', student.totalAmount], ['Deposit', student.deposit],
        ].map(([label, amount]) => <div key={label}>
          <dt>{t(label)}</dt><dd>{currency.format(amount ?? 0)}</dd>
        </div>)}
      </dl>
    </section>

    <div className="student-overview-info">
      <section className="panel student-info-card">
        <h2><FiCreditCard aria-hidden="true" /> Payment instructions</h2>
        <p>{branch.paymentInstructions || 'Contact the hostel office for payment instructions.'}</p>
        <button className="button secondary compact" type="button" onClick={() => navigateTo('payments')}>View payment history</button>
      </section>
      <section className="panel student-info-card">
        <h2><FiPhone aria-hidden="true" /> Hostel office</h2>
        {branch.noticeDays != null && <p>Checkout notice period: {branch.noticeDays} days.</p>}
        {contactNumber ? <a className="text-link" href={'tel:' + contactNumber}>{branch.phone}</a> : <p>Contact the hostel office for checkout arrangements.</p>}
      </section>
    </div>
  </>;
}

export default function Portal() {
  const [token, setToken] = useState(sessionStorage.getItem(tokenKey)), [tab, setTab] = useState('overview'), [state, setState] = useState({ loading: Boolean(token), error: '', data: null }), [version, setVersion] = useState(0), [receipt, setReceipt] = useState(null), [error, setError] = useState('');
  const [setupRequired, setSetupRequired] = useState(() => Boolean(token) && sessionStorage.getItem(setupKey) === 'true');
  const liveNotices = useNoticeSocket(setupRequired ? null : token);
  const noticeRevision = tab === 'notices' ? liveNotices.revision : 0;
  const [hostelName, setHostelName] = useState('');
  const [setupBusy, setSetupBusy] = useState(false);
  const setupRequest = useRef(false);
  const { search } = useLocation();
  const navigate = useNavigate();
  const branch = new URLSearchParams(search).get('branch') || '';
  const signInPath = '/student' + search;
  const homePath = '/student/home' + search;
  const { t } = useLanguage();
  function saveSession(data) {
    sessionStorage.setItem(tokenKey, data.token);
    sessionStorage.setItem(setupKey, String(Boolean(data.passwordChangeRequired)));
    setToken(data.token);
    setSetupRequired(Boolean(data.passwordChangeRequired));
    setTab('overview');
  }
  function signOut() { setError(''); setHostelName(''); sessionStorage.removeItem(tokenKey); sessionStorage.removeItem(setupKey); setSetupRequired(false); setToken(null); setState({ data: null, error: '', loading: false }); setReceipt(null); navigate(signInPath, { replace: true }); }
  function request(path, options = {}) {
    return api('/portal' + path, { ...options, authToken: token }).catch(err => { if (err.message.startsWith('Please sign in again')) signOut(); throw err; });
  }
  async function completeSetup(path, body) {
    if (setupRequest.current) return;
    setupRequest.current = true;
    setSetupBusy(true);
    setError('');
    try {
      saveSession(await request(path, { method: 'POST', body }));
      navigate(homePath, { replace: true });
    } finally {
      setupRequest.current = false;
      setSetupBusy(false);
    }
  }
  function deferPassword() {
    completeSetup('/password/defer', {}).catch(error => setError(error.message));
  }
  const reload = () => setVersion(v => v + 1);
  useEffect(() => {
    if (!token || setupRequired || tab === 'password') return;
    const controller = new AbortController();
    setState({ tab, loading: true, error: '', data: null }); setReceipt(null);
    api('/portal' + (tab === 'overview' ? '/me' : tab === 'meal-opt-outs' ? '/meal-opt-outs?includeWindow=true' : '/' + tab), { signal: controller.signal, authToken: token }).then(data => {
      if (controller.signal.aborted) return;
      if (tab === 'overview') setHostelName(data?.branch?.name || '');
      setState({ tab, data, loading: false, error: '' });
    }).catch(err => { if (!controller.signal.aborted) { if (err.message.startsWith('Please sign in again')) signOut(); else setState({ tab, data: null, loading: false, error: err.message }); } });
    return () => controller.abort();
  }, [token, tab, version, setupRequired, noticeRevision]);
  if (!token || setupRequired) {
    return <main className="student-auth">
      <header className="student-auth-header">
        <span className="brand">hostel.</span>
        <LanguageSelect />
      </header>
      <section className="student-auth-card" aria-labelledby="student-auth-title">
        <div className="student-auth-icon" aria-hidden="true">
          {setupRequired ? <FiKey /> : <FiUser />}
        </div>
        <h1 id="student-auth-title">{setupRequired ? 'Set your password' : 'Student portal'}</h1>
        {setupRequired ? <>
          <p className="student-auth-intro">Choose a new password with at least 10 characters to finish signing in.</p>
          <Notice message={error} />
          <Form key="student-password-setup" fields={[
            { name: 'password', label: 'New password', type: 'password', autoComplete: 'new-password', minLength: 10 },
            { name: 'confirmPassword', label: 'Confirm password', type: 'password', autoComplete: 'new-password', minLength: 10 },
          ]} label="Save and continue" onSubmit={body => completeSetup('/password/setup', body)} />
          <button className="button secondary student-auth-skip" type="button" disabled={setupBusy} onClick={deferPassword}>Skip for now</button>
          <p className="student-auth-help">Go to student home and finish password setup later.</p>
        </> : <>
          <p className="student-auth-intro">Sign in with your registered phone number and password.</p>
          <Form key="student-login" fields={[
            { ...phoneInput, name: 'phone', label: 'Phone number', autoComplete: 'username' },
            { name: 'password', label: 'Password', type: 'password', autoComplete: 'current-password', maxLength: 256 },
          ]} label="Sign in" onSubmit={async body => {
            const data = await api('/portal/login', { method: 'POST', body: { ...body, ...(branch && { branch }) }, authToken: null });
            saveSession(data);
            navigate(data.passwordChangeRequired ? signInPath : homePath, { replace: true });
          }} />
          <p className="student-auth-help"><strong>First time signing in?</strong> Use your registered phone number as your temporary password.</p>
          <p className="student-auth-footer"><Link to="/login">Admin sign in</Link></p>
        </>}
      </section>
    </main>;
  }
  const data = state.tab === tab ? state.data : null;
  const canChangeMeal = date => date >= data.minDate && date <= data.maxDate;
  function selectTab(nextTab) {
    setTab(nextTab);
    setError('');
    setReceipt(null);
  }

  return <main className="portal-page student-portal">
    <header className="student-portal-header">
      <div className="student-portal-identity">
        <span className="student-portal-emblem"><FiHome aria-hidden="true" /></span>
        <div>
          <h1>{hostelName || 'Student portal'}</h1>
          {hostelName && <p>Student portal</p>}
        </div>
      </div>
      <div className="student-portal-actions">
        <LanguageSelect />
        <button className="button" type="button" aria-pressed={tab === 'password'} onClick={() => selectTab('password')}>
          <FiKey aria-hidden="true" /> {t('Change password')}
        </button>
        <button className="button" type="button" onClick={signOut}><FiLogOut aria-hidden="true" /> {t('Sign out')}</button>
      </div>
    </header>
    <nav className="student-portal-nav" aria-label="Student portal">
      {portalTabs.map(([key, label, Icon]) => <button type="button" key={key} aria-current={tab === key ? 'page' : undefined} onClick={() => selectTab(key)}>
        <Icon aria-hidden="true" /><span>{t(label)}</span>
      </button>)}
    </nav>
    {liveNotices.notice && <section className="student-notice-alert">
      <FiBell aria-hidden="true" />
      <div role="status">
        <strong>{liveNotices.notice.title}</strong>
        <p>New hostel notice</p>
        <p className="student-notice-preview">{liveNotices.notice.message}</p>
      </div>
      <div className="student-notice-actions">
        <button className="button secondary" type="button" onClick={() => {
          selectTab('notices');
          liveNotices.dismiss();
        }}>View notices</button>
        <button className="button secondary" type="button" onClick={liveNotices.dismiss}>Dismiss</button>
      </div>
    </section>}
    <div className="student-portal-content">
      <Notice message={error} />
      <Receipt value={receipt} onClose={() => setReceipt(null)} />

    {tab === 'password' ? <section className="student-portal-password">
      <Heading title="Change password" description="Enter your current password and a new password with at least 10 characters." />
      <Form fields={[
        { name: 'currentPassword', label: 'Current password', type: 'password', autoComplete: 'current-password', maxLength: 256 },
        { name: 'password', label: 'New password', type: 'password', autoComplete: 'new-password', minLength: 10 },
      ]} label="Save password" onSubmit={async body => {
        saveSession(await request('/password', { method: 'POST', body }));
        navigate(homePath, { replace: true });
      }} />
    </section> : <>
      {sectionTitles[tab] && <h2 className="student-section-title">{t(sectionTitles[tab])}</h2>}
      <State {...state} loading={state.loading || state.tab !== tab} retry={reload}>{data && <>
        {tab === 'overview' && <PortalOverview student={data.student} branch={data.branch} navigateTo={selectTab} />}
        {tab === 'fees' && <Table rows={data} columns={[
          { key: 'period', label: 'Period', value: row => row.month + '/' + row.year },
          { key: 'amount', label: 'Amount', render: row => currency.format(row.amount) },
          { key: 'paidAmount', label: 'Paid', render: row => currency.format(row.paidAmount) },
          { key: 'due', label: 'Due', render: row => currency.format(Math.max(0, row.amount - row.paidAmount)) },
          { key: 'status', label: 'Status', render: row => <span className={'billing-pill billing-pill-' + row.status}>{t(row.status)}</span> },
        ]} />}
        {tab === 'payments' && <Table rows={data} columns={[
          { key: 'createdAt', label: 'Date', value: row => displayDate(row.createdAt) },
          { key: 'amount', label: 'Amount', render: row => currency.format(row.amount) },
          { key: 'method', label: 'Method', value: row => t(row.method) },
        ]} actions={row => <button className="button secondary compact" type="button" onClick={() => {
          request('/payments/' + row._id + '/receipt').then(setReceipt).catch(error => setError(error.message));
        }}>Receipt</button>} />}
        {tab === 'notices' && (data.length ? <div className="student-announcements">
          {data.map(notice => <article className="panel student-info-card" key={notice._id}>
            <h3><FiBell aria-hidden="true" /> {notice.title}</h3>
            <p>{notice.message}</p>
            <time dateTime={notice.createdAt}>{displayDate(notice.createdAt)}</time>
          </article>)}
        </div> : <State empty />)}
        {tab === 'menus' && <Table rows={data} columns={[
          { key: 'day', label: 'Day', value: row => t(row.day) },
          { key: 'breakfast', label: 'Breakfast' }, { key: 'lunch', label: 'Lunch' }, { key: 'dinner', label: 'Dinner' },
        ]} />}
        {tab === 'complaints' && <div className="student-activity">
          <Form fields={[
            { name: 'title', label: 'Title', maxLength: 150 },
            { name: 'category', label: 'Category', options: ['water', 'wifi', 'cleaning', 'electrical', 'other'] },
            { name: 'description', label: 'Description', type: 'textarea' },
          ]} label="Submit complaint" onSubmit={async body => {
            await request('/complaints', { method: 'POST', body }); reload();
          }} />
          <Table rows={data} columns={[
            { key: 'title', label: 'Title' }, { key: 'status', label: 'Status', value: row => t(row.status) },
            { key: 'resolution', label: 'Resolution' },
          ]} />
        </div>}
        {tab === 'meal-opt-outs' && <>
          <p className="notice">Choose a date from tomorrow through the next 30 days. Meal opt-outs help the kitchen plan headcounts.</p>
          <div className="student-activity">
            <Form fields={[
              { name: 'date', label: 'Date', type: 'date', min: data.minDate, max: data.maxDate },
              { name: 'meal', label: 'Meal', options: ['breakfast', 'lunch', 'dinner'] },
            ]} label="Opt out" onSubmit={async body => {
              if (!canChangeMeal(body.date)) throw new Error('Choose a date from tomorrow through the next 30 days.');
              await request('/meal-opt-outs', { method: 'POST', body }); reload();
            }} />
            <Table rows={data.records} columns={[
              { key: 'date', label: 'Date' }, { key: 'meal', label: 'Meal', value: row => t(row.meal) },
            ]} actions={row => canChangeMeal(row.date) && <button className="button secondary compact" type="button" onClick={() => {
              request('/meal-opt-outs/' + row._id, { method: 'DELETE' }).then(reload).catch(error => setError(error.message));
            }}>Restore meal</button>} />
          </div>
        </>}
        {tab === 'leaves' && <div className="student-activity">
          <Form fields={[
            { name: 'reason', label: 'Reason', type: 'textarea', maxLength: 1000 },
            { name: 'from', label: 'From', type: 'datetime-local' },
            { name: 'until', label: 'Until', type: 'datetime-local' },
          ]} label="Request leave" onSubmit={async body => {
            await request('/leaves', { method: 'POST', body: {
              ...body, from: new Date(body.from).toISOString(), until: new Date(body.until).toISOString(),
            } }); reload();
          }} />
          <Table rows={data} columns={[
            { key: 'reason', label: 'Reason' }, { key: 'from', label: 'From', value: row => displayDate(row.from) },
            { key: 'until', label: 'Until', value: row => displayDate(row.until) },
            { key: 'status', label: 'Status', value: row => t(row.status) },
          ]} />
        </div>}
    </>}</State></>}
    </div>
  </main>;
}
