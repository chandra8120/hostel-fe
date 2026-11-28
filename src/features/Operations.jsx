import { useState } from 'react';
import { FiCalendar, FiChevronLeft, FiChevronRight, FiCoffee, FiEdit2, FiMoon, FiSun } from 'react-icons/fi';
import useCollection from '../hooks/useCollection';
import useResource from '../hooks/useResource';
import useAuth from '../hooks/useAuth';
import { api } from '../services/api';
import { Heading, State } from '../components/UI';
import { Form, Table } from './shared';
import BranchRecords from './BranchRecords';
const mealTypes = [
  ['breakfast', 'Breakfast', FiCoffee],
  ['lunch', 'Lunch', FiSun],
  ['dinner', 'Dinner', FiMoon],
];
const weekdays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const hostelDate = new Intl.DateTimeFormat('sv-SE', { dateStyle: 'short', timeZone: 'Asia/Kolkata' });
const preparationDate = new Intl.DateTimeFormat('en-IN', { dateStyle: 'full', timeZone: 'UTC' });

function shiftDate(value, days) {
  const day = new Date(value + 'T00:00:00Z');
  day.setUTCDate(day.getUTCDate() + days);
  return day.toISOString().slice(0, 10);
}

function Meals() {
  const menus = useCollection('/menus');
  const { canManage } = useAuth();
  const today = hostelDate.format(new Date());
  const tomorrow = shiftDate(today, 1);
  const [target, setTarget] = useState(tomorrow);
  const [editingDay, setEditingDay] = useState('');
  const optOuts = useResource('/meal-opt-outs?date=' + target);
  const menuByDay = new Map(menus.data.map(menu => [menu.day, menu]));
  const selectedDay = (new Date(target + 'T00:00:00Z').getUTCDay() + 6) % 7;

  return <div className="meals-page">
    <Heading title="Meals" description="Plan the weekly menu and check how many meals the kitchen should prepare." />
    <section className="panel meals-preparation" aria-labelledby="meals-headcount">
      <div className="meals-preparation-header">
        <div>
          <h2 id="meals-headcount">Kitchen headcount</h2>
          <p><time dateTime={target}>{preparationDate.format(new Date(target + 'T00:00:00Z'))}</time></p>
        </div>
        <div className="meals-date-controls">
          <div className="meals-date-picker">
            <button className="button secondary" type="button" aria-label="Previous day" disabled={target === '0001-01-01'} onClick={() => setTarget(shiftDate(target, -1))}><FiChevronLeft /></button>
            <label className="field">
              <span><FiCalendar aria-hidden="true" /> Preparation date</span>
              <input type="date" min="0001-01-01" max="9999-12-31" value={target} onChange={event => {
                if (event.target.value && event.target.validity.valid) setTarget(event.target.value);
              }} />
            </label>
            <button className="button secondary" type="button" aria-label="Next day" disabled={target === '9999-12-31'} onClick={() => setTarget(shiftDate(target, 1))}><FiChevronRight /></button>
          </div>
          <div className="meals-date-shortcuts">
            <button className="button secondary compact" type="button" aria-pressed={target === today} onClick={() => setTarget(today)}>Today</button>
            <button className="button secondary compact" type="button" aria-pressed={target === tomorrow} onClick={() => setTarget(tomorrow)}>Tomorrow</button>
          </div>
        </div>
      </div>
      <State {...optOuts} loading={optOuts.loading || Boolean(optOuts.data && optOuts.data.date !== target)} retry={optOuts.reload}>
        {optOuts.data && <>
          <div className="meals-counts">
            {mealTypes.map(([key, label, Icon]) => <article className="meal-count" key={key}>
              <span className="meal-count-icon"><Icon aria-hidden="true" /></span>
              <div><h3>{label}</h3><p><strong>{optOuts.data.estimates[key]}</strong> meals</p></div>
            </article>)}
          </div>
          <div className="meals-opt-outs">
            <h3>Student opt-outs</h3>
            {optOuts.data.records.length ? <Table rows={optOuts.data.records} columns={[
              { key: 'student', label: 'Student', value: record => record.studentId?.name },
              { key: 'meal', label: 'Meal', value: record => mealTypes.find(([key]) => key === record.meal)?.[1] || record.meal },
            ]} /> : <p>No students opted out for this date.</p>}
          </div>
        </>}
      </State>
    </section>

    <section aria-labelledby="meals-weekly-menu">
      <div className="meals-section-heading">
        <h2 id="meals-weekly-menu">Weekly menu</h2>
        <p>The menu repeats each week.</p>
      </div>
      <State {...menus} retry={menus.reload}>
        <div className="meals-week-grid">
          {weekdays.map((day, index) => {
            const key = day.toLowerCase();
            const menu = menuByDay.get(key);
            return <article className={'panel meal-day' + (index === selectedDay ? ' meal-day-selected' : '')} key={key}>
              <header>
                <h3>{day}</h3>
                {canManage && <button className="button secondary compact" type="button" aria-label={'Edit ' + day + ' menu'}
                  aria-expanded={editingDay === key} onClick={() => setEditingDay(editingDay === key ? '' : key)}>
                  <FiEdit2 aria-hidden="true" /> Edit
                </button>}
              </header>
              {editingDay === key && canManage ? <Form key={key} initial={menu} fields={mealTypes.map(([name, label]) => ({
                name, label, type: 'textarea', maxLength: 500,
              }))} label="Save menu" onSubmit={async body => {
                await api('/menus/' + key, { method: 'PUT', body });
                setEditingDay('');
                menus.reload();
              }} /> : <dl>
                {mealTypes.map(([name, label, Icon]) => <div key={name}>
                  <dt><Icon aria-hidden="true" /> {label}</dt>
                  <dd>{menu?.[name] || 'Not set'}</dd>
                </div>)}
              </dl>}
            </article>;
          })}
        </div>
      </State>
    </section>
  </div>;
}
export default function Operations({ mode }) { return mode === 'meals' ? <Meals /> : <BranchRecords key={mode} mode={mode} />; }
