import { useState } from 'react';
import { FiCalendar, FiPieChart, FiPlus } from 'react-icons/fi';
import { Heading, Notice, State } from '../components/UI';
import useCollection from '../hooks/useCollection';
import { api } from '../services/api';
import { Form, Table } from './shared';

const categories = [
  ['rent', 'Rent'], ['electricity', 'Electricity'], ['groceries', 'Groceries'],
  ['salary', 'Salary'], ['maintenance', 'Maintenance'], ['other', 'Other'],
];
const categoryLabel = new Map(categories);
const currency = new Intl.NumberFormat('en-IN', {
  style: 'currency', currency: 'INR', minimumFractionDigits: 0, maximumFractionDigits: 2,
});
const displayExpenseDate = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeZone: 'UTC' });
const hostelDate = new Intl.DateTimeFormat('sv-SE', { dateStyle: 'short', timeZone: 'Asia/Kolkata' });

export default function Expenses() {
  const result = useCollection('/expenses');
  const [creating, setCreating] = useState(false);
  const [message, setMessage] = useState('');
  const [month, setMonth] = useState('');
  const [category, setCategory] = useState('');
  const monthExpenses = result.data.filter(expense => !month || expense.date?.startsWith(month + '-'));
  const rows = monthExpenses.filter(expense => !category || expense.category === category);
  const total = rows.reduce((sum, expense) => sum + expense.amount, 0);
  const breakdown = new Map();
  for (const expense of monthExpenses) {
    breakdown.set(expense.category, (breakdown.get(expense.category) || 0) + expense.amount);
  }
  const categoryTotals = [...breakdown].sort(([, a], [, b]) => b - a);

  return <div className="billing-page">
    <Heading title="Expenses" description="Record hostel operating costs and review where the branch spends money."
      action={<button className="button" type="button" aria-expanded={creating} onClick={() => {
        setCreating(open => !open);
        setMessage('');
      }}><FiPlus aria-hidden="true" /> Add expense</button>} />
    <Notice message={message} success />
    {creating && <section className="panel billing-surface" aria-labelledby="new-expense">
      <h2 id="new-expense">New expense</h2>
      <Form initial={{ date: hostelDate.format(new Date()) }} fields={[
        { name: 'title', label: 'Expense title', maxLength: 150 },
        { name: 'category', label: 'Category', options: categories.map(([value, label]) => ({ value, label })) },
        { name: 'amount', label: 'Amount (₹)', type: 'number', max: 100000000 },
        { name: 'date', label: 'Expense date', type: 'date' },
        { name: 'note', label: 'Note (optional)', type: 'textarea', optional: true, maxLength: 1000 },
      ]} label="Save expense" onSubmit={async body => {
        await api('/expenses', { method: 'POST', body });
        setCreating(false);
        setMonth(body.date.slice(0, 7));
        setCategory('');
        setMessage('Expense added.');
        result.reload();
      }} />
    </section>}
    <State {...result} retry={result.reload}>
      <section className="panel billing-surface expense-controls" aria-labelledby="expense-filters">
        <h2 id="expense-filters">Filter expenses</h2>
        <div className="billing-filters">
          <label className="field"><span><FiCalendar aria-hidden="true" /> Expense month</span>
            <input type="month" value={month} onChange={event => setMonth(event.target.value)} />
          </label>
          <label className="field">Expense category
            <select value={category} onChange={event => setCategory(event.target.value)}>
              <option value="">All categories</option>
              {categories.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
            </select>
          </label>
          {(month || category) && <button className="button secondary" type="button" onClick={() => { setMonth(''); setCategory(''); }}>Clear filters</button>}
        </div>
      </section>

      <dl className="billing-totals">
        <div><dt>Total for selected filters</dt><dd>{currency.format(total)}</dd></div>
        <div><dt>Matching expenses</dt><dd>{rows.length}</dd></div>
      </dl>
      {categoryTotals.length > 0 && <section className="panel billing-surface expense-breakdown" aria-labelledby="expense-breakdown">
        <h2 id="expense-breakdown"><FiPieChart aria-hidden="true" /> Spending by category</h2>
        <p>{month ? 'Selected month' : 'All months'}</p>
        <ul>
          {categoryTotals.map(([key, amount]) => <li key={key}>
            <div><span>{categoryLabel.get(key) || key}</span><strong>{currency.format(amount)}</strong></div>
            <progress aria-label={categoryLabel.get(key) || key} value={amount} max={Math.max(1, categoryTotals[0][1])} />
          </li>)}
        </ul>
      </section>}
      <section className="billing-records" aria-labelledby="expense-history">
        <div className="billing-section-header"><h2 id="expense-history">Expense history</h2></div>
        <Table rows={rows} columns={[
          { key: 'title', label: 'Expense' },
          { key: 'category', label: 'Category', value: expense => categoryLabel.get(expense.category) || expense.category },
          { key: 'amount', label: 'Amount', render: expense => currency.format(expense.amount) },
          { key: 'date', label: 'Date', value: expense => expense.date && displayExpenseDate.format(new Date(expense.date)) },
          { key: 'note', label: 'Note' },
        ]} />
      </section>
    </State>
  </div>;
}
