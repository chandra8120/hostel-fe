import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FiCalendar, FiChevronLeft, FiChevronRight, FiDownload, FiGrid } from 'react-icons/fi';
import { Heading, Notice, State, money } from '../components/UI';
import useResource from '../hooks/useResource';
import { downloadExport } from './shared';

const currentMonth = new Intl.DateTimeFormat('sv-SE', { year: 'numeric', month: '2-digit', timeZone: 'Asia/Kolkata' });
const monthLabel = new Intl.DateTimeFormat('en-IN', { year: 'numeric', month: 'long', timeZone: 'UTC' });
const exports = [['students', 'Students'], ['payments', 'Payments'], ['expenses', 'Expenses']];

export default function Reports() {
  const [period, setPeriod] = useState(() => currentMonth.format(new Date()));
  const [downloading, setDownloading] = useState('');
  const [exportError, setExportError] = useState('');
  const [year, month] = period.split('-').map(Number);
  const monthDate = new Date(period + '-01T00:00:00Z');
  const report = useResource(`/reports?month=${month}&year=${year}`);
  const data = report.data?.year === year && report.data.month === month ? report.data : null;

  function shiftMonth(amount) {
    const next = new Date(monthDate);
    next.setUTCMonth(next.getUTCMonth() + amount);
    setPeriod(next.toISOString().slice(0, 7));
  }

  async function exportCsv(kind) {
    setExportError('');
    setDownloading(kind);
    try { await downloadExport(kind); }
    catch (error) { setExportError(error.message); }
    finally { setDownloading(''); }
  }

  return <div className="reports-page">
    <Heading title="Reports" description="Review monthly cash flow, current occupancy and branch balances." />
    <section className="panel report-period" aria-label="Reporting period">
      <div>
        <h2>{monthLabel.format(monthDate)}</h2>
        <p>Reporting month</p>
      </div>
      <div className="report-period-picker">
        <button type="button" className="button secondary" aria-label="Previous month" disabled={period === '1970-01'} onClick={() => shiftMonth(-1)}><FiChevronLeft /></button>
        <label className="field">
          <span><FiCalendar aria-hidden="true" /> Choose month</span>
          <input aria-label="Reporting month" type="month" min="1970-01" max="9999-12" value={period} onChange={event => {
            if (event.target.value && event.target.validity.valid) setPeriod(event.target.value);
          }} />
        </label>
        <button type="button" className="button secondary" aria-label="Next month" disabled={period === '9999-12'} onClick={() => shiftMonth(1)}><FiChevronRight /></button>
      </div>
    </section>

    <State loading={report.loading || (!report.error && !data)} error={report.error} retry={report.reload}>
      {data && <>
        <section className="panel report-card" aria-labelledby="report-cash-flow">
          <h2 id="report-cash-flow">Monthly cash flow</h2>
          <div className="report-totals">
            {[
              ['Collections', data.collections], ['Expenses', data.expenses], ['Net cash flow', data.netCashFlow],
            ].map(([label, value]) => <div className="report-total" key={label}>
              <span>{label}</span><strong>{money(value)}</strong>
            </div>)}
          </div>
          <div className="report-comparison">
            {[
              ['Collections', data.collections], ['Expenses', data.expenses],
            ].map(([label, value]) => <div key={label}>
              <span>{label}</span>
              <progress aria-label={label} value={value} max={Math.max(1, data.collections, data.expenses)} />
            </div>)}
          </div>
          <p className="report-note">Cash flow uses recorded payments and expenses. Deposits and unrecorded refunds are outside this total.</p>
        </section>

        <div className="report-snapshot">
          <section className="panel report-card" aria-labelledby="report-occupancy">
            <div className="report-card-heading"><h2 id="report-occupancy">Current occupancy</h2><strong>{data.occupancy}%</strong></div>
            <progress aria-label="Bed occupancy" max="100" value={data.occupancy} />
            <p className="report-note">{data.occupiedBeds} of {data.beds} beds occupied across {data.rooms} rooms.</p>
            <Link className="text-link report-bed-link" to="/beds"><FiGrid aria-hidden="true" /> View bed map</Link>
          </section>
          <section className="panel report-card" aria-labelledby="report-branch-snapshot">
            <h2 id="report-branch-snapshot">Current branch snapshot</h2>
            <dl className="report-balances">
              {[
                ['Active students', data.activeStudents], ['Vacant beds', data.vacantBeds],
                ['Outstanding dues', money(data.outstanding)], ['Deposit liability', money(data.depositLiability)],
                ['Open complaints', data.openComplaints],
              ].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
            </dl>
          </section>
        </div>
      </>}
    </State>

    <section className="panel report-card report-exports" aria-labelledby="report-exports">
      <div>
        <h2 id="report-exports">Download CSV</h2>
        <p className="report-note">Exports include branch records across all dates.</p>
      </div>
      <div className="report-export-actions">
        {exports.map(([kind, label]) => <button className="button secondary" type="button" key={kind}
          disabled={Boolean(downloading)} onClick={() => exportCsv(kind)}>
          <FiDownload aria-hidden="true" /> {downloading === kind ? 'Downloading…' : label}
        </button>)}
      </div>
      <Notice message={exportError} />
    </section>
  </div>;
}
