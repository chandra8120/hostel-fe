import { Component } from 'react';
import { FiSearch, FiInbox, FiAlertCircle } from 'react-icons/fi';
import { useLanguage } from '../context/Language';
export const money = value => new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0
}).format(Number(value) || 0);
export function Heading({
  eyebrow = 'HOSTEL WORKSPACE',
  title,
  description,
  action
}) {
  const { t } = useLanguage();
  return <header className="page-heading">
  <div>
    <div className="eyebrow">{eyebrow}</div>
    <h1>{t(title)}</h1>
    <p>{description}</p>
  </div>
  {action}
  </header>;
}
export function State({
  loading,
  error,
  retry,
  empty,
  children
}) {
  if (loading) return <div className="state" role="status"><span className="spinner" />Loading your workspace…</div>;
  if (error) return <div className="state" role="alert">
  <FiAlertCircle size={28} />
  <h3>Something needs attention</h3>
  <p>{error}</p>
  {retry && <button className="button secondary" onClick={retry}>Try again</button>}
  </div>;
  if (empty) return <div className="state">
  <FiInbox size={32} />
  <h3>No records found</h3>
  <p>Add your first record or adjust your filters.</p>
  </div>;
  return children;
}
export function Search({
  value,
  onChange,
  placeholder
}) {
  return <label className="search">
  <FiSearch />
  <input aria-label={placeholder} placeholder={placeholder} value={value} onChange={e => onChange(e.target.value)} />
  </label>;
}
export function Field({
  label,
  children,
  ...props
}) {
  const { t } = useLanguage();
  return <label className="field">
  <span>{t(label)}</span>
  {children || <input {...props} />}
  </label>;
}
export function Notice({
  message,
  success
}) {
  return message ? <div className={'notice ' + (success ? 'success' : '')} role={success ? 'status' : 'alert'}>{message}</div> : null;
}
export function Badge({
  children,
  positive = true
}) {
  return <span className={'badge ' + (positive ? 'green' : 'amber')}>
  <i />
  {children}
  </span>;
}
export class ErrorBoundary extends Component {
  state = {
    failed: false
  };
  static getDerivedStateFromError() {
    return {
      failed: true
    };
  }
  render() {
    return this.state.failed ? <div className="state">
  <h2>We couldn't open this screen</h2>
  <button className="button" onClick={() => window.location.reload()}>Reload application</button>
    </div> : this.props.children;
  }
}
