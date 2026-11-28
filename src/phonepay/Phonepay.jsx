import  { useMemo, useState } from 'react';
import { FiCreditCard } from 'react-icons/fi';
import useCollection from '../hooks/useCollection';
import { Heading, Search, State } from '../components/UI';
export default function Payments() {
  const result = useCollection('/phonepay/admin/');
  const [query, setQuery] = useState('');
  const filtered = useMemo(() => result.data.filter(e => [e.name, e.phone].some(v => String(v ?? '').toLowerCase().includes(query.toLowerCase()))), [result.data, query]);
  return <>
  <Heading title="Every payment. In perspective." description="Browse submitted PhonePe records and payment images." />
  <div className="toolbar standalone">
    <Search value={query} onChange={setQuery} placeholder="Search name or phone…" />
    <span className="muted">{filtered.length} records</span>
  </div>
  <State {...result} retry={result.reload} empty={!filtered.length}><div className="payment-grid">{filtered.map(entry => <article className="payment-card" key={entry._id}>
        <div className="payment-image">{entry.image && /^[A-Za-z0-9+/=\s]+$/.test(entry.image) && entry.image.length < 14000000 ? <img src={'data:image/jpeg;base64,' + entry.image} alt={'Payment record for ' + entry.name} loading="lazy" decoding="async" /> : <FiCreditCard size={40} />}</div>
        <div className="payment-detail">
          <span className="eyebrow">PAYMENT RECORD</span>
          <h2>{entry.name}</h2>
          <p>{entry.phone}</p>
          {entry.description && <p>{entry.description}</p>}
        </div>
      </article>)}</div></State>
  </>;
}
