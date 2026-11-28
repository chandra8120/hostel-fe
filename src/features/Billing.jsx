import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { FiFileText, FiPlus, FiPrinter, FiX } from 'react-icons/fi';
import useAuth from '../hooks/useAuth';
import useCollection from '../hooks/useCollection';
import { api } from '../services/api';
import { Heading, Notice, State } from '../components/UI';
import { Form, Table, displayDate } from './shared';

const currency = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 0, maximumFractionDigits: 2 });
const monthName = new Intl.DateTimeFormat('en-IN', { month: 'short', year: 'numeric', timeZone: 'UTC' });
const currentMonth = new Intl.DateTimeFormat('sv-SE', { year: 'numeric', month: '2-digit', timeZone: 'Asia/Kolkata' });
const methods = [['cash', 'Cash'], ['bank', 'Bank transfer'], ['online', 'Online']];
const labelForMethod = method => methods.find(([key]) => key === method)?.[1] || method;
const periodKey = fee => `${fee.year}-${String(fee.month).padStart(2, '0')}`;
const periodName = fee => monthName.format(new Date(periodKey(fee) + '-01T00:00:00Z'));
const feeDue = fee => Math.max(0, Math.round((fee.amount - fee.paidAmount) * 100) / 100);

function Totals({ items }) {
  return <dl className="billing-totals">
    {items.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
  </dl>;
}

export function Receipt({ value, onClose }) {
  const receipt = useRef(null);
  useEffect(() => {
    if (!value) return;
    receipt.current?.focus({ preventScroll: true });
    receipt.current?.scrollIntoView?.({ block: 'nearest' });
  }, [value]);
  if (!value) return null;
  const { payment, branch } = value;
  return <section className="panel billing-receipt receipt" aria-label="Payment receipt" tabIndex={-1} ref={receipt}>
    <div className="receipt-controls">
      <button className="button secondary" type="button" onClick={() => window.print()}><FiPrinter aria-hidden="true" /> Print / Save PDF</button>
      <button className="button secondary" type="button" onClick={onClose}><FiX aria-hidden="true" /> Close</button>
    </div>
    <div className="billing-receipt-header">
      <div><h2>{branch.name}</h2><p>{[branch.address, branch.phone].filter(Boolean).join(' · ')}</p></div>
      <div><span>Amount received</span><strong>{currency.format(payment.amount)}</strong></div>
    </div>
    <h3>Payment receipt</h3>
    <dl>
      {[
        ['Receipt', payment.receiptNo], ['Student', payment.studentId?.name],
        ['Date', displayDate(payment.createdAt)], ['Method', labelForMethod(payment.method)],
        ['Reference', payment.reference || '—'], ['Against', payment.feeId ? 'Monthly fee' : 'Admission fee'],
      ].map(([label, detail]) => <div key={label}><dt>{label}</dt><dd>{detail}</dd></div>)}
    </dl>
  </section>;
}

export function Fees() {
  const result = useCollection('/fees');
  const { canManage } = useAuth();
  const [showGeneration, setShowGeneration] = useState(false);
  const [generated, setGenerated] = useState('');
  const [period, setPeriod] = useState('');
  const [status, setStatus] = useState('');
  const periodFees = result.data.filter(fee => !period || periodKey(fee) === period);
  const rows = periodFees.filter(fee => !status || fee.status === status);
  const total = periodFees.reduce((values, fee) => [
    values[0] + fee.amount, values[1] + fee.paidAmount, values[2] + feeDue(fee),
  ], [0, 0, 0]);

  return <div className="billing-page">
    <Heading title="Fees" description="Track monthly room rent, payments and outstanding dues."
      action={canManage && <button className="button" type="button" aria-expanded={showGeneration}
        onClick={() => setShowGeneration(open => !open)}><FiPlus aria-hidden="true" /> Generate monthly fees</button>} />
    <Notice message={generated} success />
    {canManage && showGeneration && <section className="panel billing-surface" aria-label="Generate monthly fees">
      <h2>Generate monthly fees</h2>
      <p>Fees use the current room rent for the selected month.</p>
      <Form initial={{ period: currentMonth.format(new Date()) }}
        fields={[{ name: 'period', label: 'Billing month', type: 'month', min: '1970-01', max: '9999-12' }]}
        label="Generate fees" onSubmit={async ({ period: monthValue }) => {
          const [year, month] = monthValue.split('-').map(Number);
          const data = await api('/fees/generate', { method: 'POST', body: { year, month } });
          setGenerated(data.message);
          setPeriod(monthValue);
          setStatus('');
          setShowGeneration(false);
          result.reload();
        }} />
    </section>}
    <State {...result} retry={result.reload}>
      <Totals items={['Total billed', 'Paid', 'Outstanding'].map((label, index) => [label, currency.format(total[index])])} />
      <section className="billing-records" aria-labelledby="fee-ledger">
        <div className="billing-section-header">
          <h2 id="fee-ledger">Fee ledger</h2>
          <div className="billing-filters">
            <label className="field">Fee month<input type="month" value={period} onChange={event => setPeriod(event.target.value)} /></label>
            <label className="field">Fee status<select value={status} onChange={event => setStatus(event.target.value)}>
              <option value="">All statuses</option><option value="pending">Pending</option><option value="paid">Paid</option>
            </select></label>
          </div>
        </div>
        <Table rows={rows} columns={[
          { key: 'student', label: 'Student', value: fee => fee.studentId?.name },
          { key: 'period', label: 'Billing month', value: periodName },
          { key: 'amount', label: 'Billed', render: fee => currency.format(fee.amount) },
          { key: 'paidAmount', label: 'Paid', render: fee => currency.format(fee.paidAmount) },
          { key: 'due', label: 'Due', value: feeDue, render: fee => currency.format(feeDue(fee)) },
          { key: 'status', label: 'Status', render: fee => <span className={'billing-pill billing-pill-' + fee.status}>
            {fee.status === 'paid' ? 'Paid' : fee.paidAmount > 0 ? 'Partially paid' : 'Pending'}
          </span> },
        ]} actions={canManage ? fee => fee.status !== 'paid' && fee.studentId?._id && <Link
          className="button secondary compact" to={'/payments?' + new URLSearchParams({ student: fee.studentId._id, fee: fee._id })}>Record payment</Link> : undefined} />
      </section>
    </State>
  </div>;
}

function RecordPayment({ preferredStudent, preferredFee, onRecord, requestId }) {
  const students = useCollection('/students'), fees = useCollection('/fees');
  const [studentId, setStudentId] = useState(preferredStudent);
  const student = students.data.find(entry => entry._id === studentId);
  const studentFees = fees.data.filter(fee => fee.studentId?._id === studentId && fee.status !== 'paid');
  const selectedFee = studentFees.some(fee => fee._id === preferredFee) ? preferredFee : '';

  return <section className="panel billing-surface" aria-labelledby="record-payment">
    <h2 id="record-payment">Record a payment</h2>
    <p>Choose the student and which balance the payment should cover.</p>
    <State loading={students.loading || fees.loading} error={students.error || fees.error} retry={() => { students.reload(); fees.reload(); }}>
      <label className="field billing-payer">Student
        <select value={student ? studentId : ''} onChange={event => setStudentId(event.target.value)}>
          <option value="">Select a student</option>
          {students.data.map(entry => <option key={entry._id} value={entry._id}>{entry.name}{entry.vacateDate ? ' (vacated)' : ''}</option>)}
        </select>
      </label>
      {student && <Form key={studentId} initial={{ feeId: selectedFee }} fields={[
        { name: 'feeId', label: 'Apply payment to', options: [
          { value: 'admission', label: 'Admission fee · ' + currency.format(student.dueAmount || 0) + ' due' },
          ...studentFees.map(fee => ({ value: fee._id, label: periodName(fee) + ' · ' + currency.format(feeDue(fee)) + ' due' })),
        ] },
        { name: 'amount', label: 'Amount (₹)', type: 'number', min: 0.01 },
        { name: 'method', label: 'Payment method', options: methods.map(([value, label]) => ({ value, label })) },
        { name: 'reference', label: 'Reference (optional)', optional: true, maxLength: 120 },
      ]} label="Save payment" onSubmit={async ({ feeId, ...body }) => {
        const payment = await api('/payments', { method: 'POST', body: {
          ...body, studentId, ...(feeId !== 'admission' && { feeId }), requestId,
        } });
        onRecord(payment);
      }} />}
    </State>
  </section>;
}

export function Payments() {
  const result = useCollection('/payments');
  const { canManage } = useAuth();
  const [params] = useSearchParams();
  const [showForm, setShowForm] = useState(() => Boolean(params.get('student')));
  const [requestId, setRequestId] = useState(() => crypto.randomUUID());
  const [method, setMethod] = useState('');
  const [recorded, setRecorded] = useState(null);
  const [receipt, setReceipt] = useState(null);
  const [receiptLoading, setReceiptLoading] = useState(false);
  const [error, setError] = useState('');
  const rows = result.data.filter(payment => !method || payment.method === method);
  const collected = result.data.reduce((sum, payment) => sum + payment.amount, 0);

  async function openReceipt(id) {
    setError('');
    setReceiptLoading(true);
    try { setReceipt(await api(`/payments/${id}/receipt`)); }
    catch (error) { setError(error.message); }
    finally { setReceiptLoading(false); }
  }

  return <div className="billing-page">
    <Heading title="Payments" description="Record collections and open printable receipts from payment history."
      action={canManage && <button className="button" type="button" aria-expanded={showForm}
        onClick={() => setShowForm(open => !open)}><FiPlus aria-hidden="true" /> Record a payment</button>} />
    <Notice message={error} />
    {recorded && <div className="billing-confirmation">
      <p role="status">Payment recorded. Receipt {recorded.receiptNo}</p>
      <button className="button secondary" type="button" disabled={receiptLoading} onClick={() => openReceipt(recorded._id)}>View new receipt</button>
    </div>}
    <Receipt value={receipt} onClose={() => setReceipt(null)} />
    {canManage && showForm && <RecordPayment preferredStudent={params.get('student') || ''} preferredFee={params.get('fee') || ''}
      requestId={requestId} onRecord={payment => {
        setRecorded(payment);
        setRequestId(crypto.randomUUID());
        setShowForm(false);
        result.reload();
      }} />}
    <State {...result} retry={result.reload}>
      <Totals items={[[ 'Total recorded collections', currency.format(collected)], ['Payments recorded', result.data.length]]} />
      <section className="billing-records" aria-labelledby="payment-history">
        <div className="billing-section-header">
          <h2 id="payment-history">Payment history</h2>
          <label className="field">Payment method<select value={method} onChange={event => setMethod(event.target.value)}>
            <option value="">All methods</option>
            {methods.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select></label>
        </div>
        <Table rows={rows} columns={[
          { key: 'student', label: 'Student', value: payment => payment.studentId?.name },
          { key: 'amount', label: 'Amount', render: payment => currency.format(payment.amount) },
          { key: 'method', label: 'Method', value: payment => labelForMethod(payment.method) },
          { key: 'createdAt', label: 'Date', value: payment => displayDate(payment.createdAt) },
          { key: 'receiptNo', label: 'Receipt' },
        ]} actions={payment => <button className="button secondary compact" type="button"
          disabled={receiptLoading} onClick={() => openReceipt(payment._id)}><FiFileText aria-hidden="true" /> View receipt</button>} />
      </section>
    </State>
  </div>;
}
