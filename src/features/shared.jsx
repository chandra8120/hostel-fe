import { useState } from 'react';
import { api } from '../services/api';
import { Field, Notice, State } from '../components/UI';
import { useLanguage } from '../context/Language';
export function Form({ fields, onSubmit, label = 'Save', initial = {}, children }) {
  const [busy, setBusy] = useState(false), [notice, setNotice] = useState(null), [version, setVersion] = useState(0);
  const { t } = useLanguage();
  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const element = event.currentTarget;
    const values = new FormData(element), body = {};
    fields.forEach(field => {
      const value = field.multiple ? values.getAll(field.name) : values.get(field.name);
      if (field.optional && !value) return;
      body[field.name] = field.type === 'number' ? Number(value) : field.type === 'checkbox' ? value === 'on' : value;
    });
    setBusy(true); setNotice(null);
    try { const result = await onSubmit(body); setNotice({ success: true, message: result?.message || 'Saved successfully' }); element.reset(); setVersion(v => v + 1); }
    catch (error) { setNotice({ message: error.message }); }
    finally { setBusy(false); }
  }
  return <form className="panel form-panel" onSubmit={submit} key={version}>
    <Notice {...notice} /><div className="form-grid">{fields.map(field => <Field key={field.name} label={field.label || field.name}>
      {field.options ? <select name={field.name} multiple={field.multiple} defaultValue={initial[field.name] ?? (field.multiple ? [] : '')} required={!field.optional}>{!field.multiple && <option value="">{t('Select')}…</option>}{field.options.map(option => <option key={option.value ?? option} value={option.value ?? option}>{t(option.label ?? option)}</option>)}</select>
        : field.type === 'textarea' ? <textarea name={field.name} defaultValue={initial[field.name] ?? ''} required={!field.optional} maxLength={field.maxLength || 2000} rows={3} />
        : <input name={field.name} onChange={field.onChange} autoComplete={field.autoComplete} minLength={field.minLength} type={field.type || 'text'} defaultValue={field.type === 'checkbox' ? undefined : initial[field.name] ?? ''} defaultChecked={field.type === 'checkbox' ? Boolean(initial[field.name]) : undefined} required={field.type !== 'checkbox' && !field.optional} min={field.min ?? (field.type === 'number' ? 0 : undefined)} max={field.max} step={field.step ?? (field.type === 'number' ? '0.01' : undefined)} maxLength={field.maxLength || (field.type === 'password' ? 72 : 500)} />}
    </Field>)}</div>{children}<div className="form-actions"><button className="button" disabled={busy}>{busy ? 'Saving…' : t(label)}</button></div>
  </form>;
}
export function Table({ rows, columns, actions, empty = 'No records found' }) {
  const { t } = useLanguage();
  const [query, setQuery] = useState(''), [page, setPage] = useState(1);
  const filtered = rows.filter(row => columns.some(column => String(typeof column.value === 'function' ? column.value(row) : row[column.key] ?? '').toLowerCase().includes(query.toLowerCase())));
  const pages = Math.max(1, Math.ceil(filtered.length / 15)), current = Math.min(page, pages);
  return <section className="panel"><div className="toolbar"><label className="search"><input aria-label={t('Search')} placeholder={t('Search')} value={query} onChange={e => { setQuery(e.target.value); setPage(1); }} /></label><span className="muted">{filtered.length} records</span></div><State empty={!filtered.length}><div className="table-wrap"><table><thead><tr>{columns.map(c => <th key={c.key}>{t(c.label || c.key)}</th>)}{actions && <th>Actions</th>}</tr></thead><tbody>{filtered.slice((current - 1) * 15, current * 15).map(row => <tr key={row._id || row.day}>{columns.map(c => <td key={c.key}>{c.render ? c.render(row) : String(c.value ? c.value(row) ?? '—' : row[c.key] ?? '—')}</td>)}{actions && <td><div className="row-actions">{actions(row)}</div></td>}</tr>)}</tbody></table></div><div className="pagination"><span>{current} / {pages}</span><div><button className="button secondary" disabled={current <= 1} onClick={() => setPage(current - 1)}>Previous</button><button className="button secondary" disabled={current >= pages} onClick={() => setPage(current + 1)}>Next</button></div></div></State></section>;
}
export function Action({ path, body, method = 'POST', children, onDone, confirm }) {
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  const { t } = useLanguage();
  return <><button className="button secondary compact" disabled={busy} onClick={async () => {
    if (confirm && !window.confirm(confirm)) return;
    setBusy(true); setError('');
    try { await api(path, { method, body }); onDone?.(); } catch (err) { setError(err.message); } finally { setBusy(false); }
  }}>{busy ? '…' : typeof children === 'string' ? t(children) : children}</button>{error && <span role="alert" className="due-text">{error}</span>}</>;
}
export async function downloadExport(kind) {
  const blob = await api('/exports/' + kind, { raw: true });
  const url = URL.createObjectURL(blob), link = document.createElement('a');
  link.href = url; link.download = kind + '.csv'; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export const personOptions = students => students.filter(s => !s.vacateDate).map(s => ({ value: s._id, label: s.name + ' · ' + s.phone }));
export const displayDate = value => value ? new Date(value).toLocaleString('en-IN') : '—';
