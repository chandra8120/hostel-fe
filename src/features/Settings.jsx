import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FiChevronRight, FiCopy, FiExternalLink, FiHome, FiPlus, FiShield, FiUsers } from 'react-icons/fi';
import useAuth from '../hooks/useAuth';
import useCollection from '../hooks/useCollection';
import { api } from '../services/api';
import { Notice, State } from '../components/UI';
import { Action, Form, Table } from './shared';

const branchFields = [
  { name: 'name', label: 'Hostel name', maxLength: 100 },
  { name: 'slug', label: 'Public page slug (e.g. sunshine-hostel)', maxLength: 100 },
  { name: 'address', label: 'Address' },
  { name: 'phone', label: 'Phone', type: 'tel', maxLength: 20 },
  { name: 'description', label: 'Description', type: 'textarea', optional: true, maxLength: 3000 },
  { name: 'facilities', label: 'Facilities (comma separated)', optional: true },
  { name: 'photos', label: 'Photo URLs (one HTTPS URL per line)', type: 'textarea', optional: true },
  { name: 'noticeDays', label: 'Notice days', type: 'number', min: 0, max: 365, step: 1 },
  { name: 'paymentInstructions', label: 'Payment instructions for residents', type: 'textarea', optional: true },
  { name: 'published', label: 'Publish hostel enquiry page', type: 'checkbox' },
];
const staffRoles = [{ value: 'manager', label: 'Manager' }, { value: 'staff', label: 'Staff' }];
const staffPassword = {
  name: 'password', label: 'New password', type: 'password', autoComplete: 'new-password', minLength: 10,
};

function BranchSettings({ auth }) {
  const [selectedId, setSelectedId] = useState(auth.branch);
  const [editor, setEditor] = useState(() => auth.branches.length ? '' : 'new');
  const [copyMessage, setCopyMessage] = useState('');
  const branch = auth.branches.find(item => item._id === selectedId) || auth.branches[0];
  const editBranch = editor === 'edit';
  const loginPath = branch ? '/student?' + new URLSearchParams({ branch: branch.slug }) : '/student';
  const loginUrl = new URL(loginPath, window.location.origin).href;

  async function copyStudentLink() {
    try {
      await navigator.clipboard.writeText(loginUrl);
      setCopyMessage('Student login link copied.');
    } catch {
      setCopyMessage('Select the link above to copy it.');
    }
  }

  async function saveBranch(body) {
    body.facilities = (body.facilities || '').split(',').map(value => value.trim()).filter(Boolean);
    body.photos = (body.photos || '').split(/\r?\n/).map(value => value.trim()).filter(Boolean);
    await api(editBranch ? '/branches/' + branch._id : '/branches', { method: editBranch ? 'PATCH' : 'POST', body });
    setEditor('');
    auth.reloadAccount();
  }

  return <section className="settings-section" aria-labelledby="settings-branches">
    <div className="settings-heading">
      <div><h2 id="settings-branches">Branches</h2><p>Choose a branch to manage its details and student login link.</p></div>
      {!editor && <button className="button" type="button" onClick={() => setEditor('new')}>
        <FiPlus aria-hidden="true" /> New branch
      </button>}
    </div>
    <div className="settings-branch-layout">
      {auth.branches.length > 0 && <div className="settings-directory" role="group" aria-label="Choose branch">
        {auth.branches.map(item => <button type="button" key={item._id} aria-pressed={branch?._id === item._id && editor !== 'new'}
          onClick={() => { setSelectedId(item._id); setEditor(''); setCopyMessage(''); }}>
          <FiHome aria-hidden="true" />
          <span><strong>{item.name}</strong><small>{item.published ? 'Enquiry page published' : 'Private enquiry page'}</small></span>
          <FiChevronRight aria-hidden="true" />
        </button>)}
      </div>}
      {editor ? <section className="panel settings-detail" aria-label={editBranch ? 'Edit branch' : 'Create a branch'}>
        <div className="settings-heading">
          <h3>{editBranch ? 'Edit ' + branch.name : 'Create a branch'}</h3>
          {branch && <button className="button secondary compact" type="button" onClick={() => setEditor('')}>Cancel</button>}
        </div>
        <Form key={editBranch ? branch._id : 'new'} fields={branchFields} label="Save branch" initial={editBranch ? {
          ...branch, facilities: (branch.facilities || []).join(', '), photos: (branch.photos || []).join('\n'),
        } : { noticeDays: 30 }} onSubmit={saveBranch} />
      </section> : branch && <article className="panel settings-detail" aria-label={branch.name + ' branch details'}>
        <div className="settings-heading">
          <div><h3>{branch.name}</h3>{branch.address && <p>{branch.address}</p>}</div>
          <button className="button secondary compact" type="button" onClick={() => setEditor('edit')}>Edit branch</button>
        </div>
        <dl className="settings-branch-info">
          <div><dt>Branch slug</dt><dd>{branch.slug}</dd></div>
          {branch.phone && <div><dt>Contact phone</dt><dd>{branch.phone}</dd></div>}
          <div><dt>Public enquiry page</dt><dd>{branch.published ? 'Published' : 'Private'}</dd></div>
        </dl>
        <div className="settings-portal-link">
          <label className="field">Student login URL
            <input readOnly value={loginUrl} onFocus={event => event.target.select()} />
          </label>
          <button className="button secondary compact" type="button" onClick={copyStudentLink}><FiCopy aria-hidden="true" /> Copy student login link</button>
          {copyMessage && <p role="status">{copyMessage}</p>}
        </div>
        <div className="settings-actions">
          <Link className="text-link" to={loginPath}>Open student portal <FiExternalLink aria-hidden="true" /></Link>
          {branch.published && <Link className="text-link" to={'/hostel/' + branch.slug}>View public page <FiExternalLink aria-hidden="true" /></Link>}
        </div>
      </article>}
    </div>
  </section>;
}

function TeamSettings({ branches }) {
  const staff = useCollection('/admin');
  const [creating, setCreating] = useState(false);
  const [selected, setSelected] = useState(null);
  const [message, setMessage] = useState('');
  const branchOptions = branches.map(branch => ({ value: branch._id, label: branch.name }));
  const accessFields = [
    { name: 'role', label: 'Role', options: staffRoles },
    { name: 'branchIds', label: 'Allowed branches', multiple: true, options: branchOptions },
  ];

  async function saveAccess(body) {
    await api(selected ? '/admin/' + selected._id : '/admin', { method: selected ? 'PATCH' : 'POST', body });
    setMessage(selected ? 'Staff access updated.' : 'Staff account created.');
    setSelected(null);
    setCreating(false);
    staff.reload();
  }

  return <section className="settings-section" aria-labelledby="settings-team">
    <div className="settings-heading">
      <div><h2 id="settings-team">Staff access</h2><p>Assign branch access and manage staff accounts.</p></div>
      {branches.length > 0 && <button className="button" type="button" aria-expanded={creating} onClick={() => {
        setSelected(null); setMessage(''); setCreating(open => !open);
      }}><FiPlus aria-hidden="true" /> Add staff</button>}
    </div>
    <Notice message={message} success />
    {!branches.length && <p>Create a branch before adding staff.</p>}
    {creating && <section className="panel billing-surface" aria-labelledby="new-staff">
      <h3 id="new-staff">Create staff account</h3>
      <Form fields={[
        { name: 'name', label: 'Name', maxLength: 100 },
        { name: 'phone', label: 'Phone', type: 'tel', maxLength: 16 },
        { ...staffPassword, label: 'Initial password (10+ characters)' }, ...accessFields,
      ]} label="Create account" onSubmit={saveAccess} />
    </section>}
    {selected && <section className="panel billing-surface" aria-labelledby="edit-staff">
      <div className="settings-heading"><h3 id="edit-staff">Manage {selected.name}</h3>
        <button className="button secondary compact" type="button" onClick={() => setSelected(null)}>Close</button></div>
      <Form key={selected._id} initial={selected} fields={accessFields} label="Save access" onSubmit={saveAccess} />
      <details className="settings-reset">
        <summary>Reset staff password</summary>
        <Form key={selected._id + '-password'} fields={[staffPassword]} label="Reset password" onSubmit={async body => {
          await api('/admin/' + selected._id + '/reset-password', { method: 'POST', body });
          setMessage('Staff password reset.');
          setSelected(null);
        }} />
      </details>
    </section>}
    <State {...staff} retry={staff.reload}>
      <Table rows={staff.data} columns={[
        { key: 'name', label: 'Name' },
        { key: 'phone', label: 'Phone' },
        { key: 'role', label: 'Role', value: row => row.role === 'owner' ? 'Owner' : staffRoles.find(role => role.value === row.role)?.label || row.role },
        { key: 'access', label: 'Branch access', value: row => row.role === 'owner' ? 'All branches'
          : branchOptions.filter(branch => row.branchIds?.includes(branch.value)).map(branch => branch.label).join(', ') },
      ]} actions={row => row.role !== 'owner' && <>
        <button className="button secondary compact" type="button" onClick={() => {
          setCreating(false); setMessage(''); setSelected(row);
        }}>Manage access</button>
        <Action path={'/admin/' + row._id} method="DELETE" confirm="Revoke this staff account immediately?" onDone={() => {
          if (selected?._id === row._id) setSelected(null);
          staff.reload();
        }}>Revoke access</Action>
      </>} />
    </State>
  </section>;
}

function SecuritySettings({ auth }) {
  return <section className="settings-section" aria-labelledby="settings-security">
    <div className="settings-heading"><div><h2 id="settings-security">Account security</h2><p>Update the password for {auth.user.name}.</p></div></div>
    <article className="panel billing-surface settings-password">
      <h3>Change your password</h3>
      <p>Use at least 10 characters. Saving signs you out on all devices.</p>
      <Form fields={[
        { name: 'currentPassword', label: 'Current password', type: 'password', autoComplete: 'current-password', maxLength: 256 },
        staffPassword,
      ]} label="Save password" onSubmit={async body => {
        await api('/admin/password', { method: 'POST', body });
        auth.signOut();
      }} />
    </article>
  </section>;
}

export default function Settings() {
  const auth = useAuth();
  const [section, setSection] = useState('branches');
  return <div className="settings-page">
    <h1>Settings</h1>
    <nav className="settings-nav" aria-label="Settings sections">
      {[
        ['branches', 'Branches', FiHome],
        ['team', 'Staff access', FiUsers],
        ['security', 'Account security', FiShield],
      ].map(([key, label, Icon]) => <button key={key} type="button" aria-current={section === key ? 'page' : undefined}
        onClick={() => setSection(key)}><Icon aria-hidden="true" /> {label}</button>)}
    </nav>
    {section === 'branches' && <BranchSettings auth={auth} />}
    {section === 'team' && <TeamSettings branches={auth.branches} />}
    {section === 'security' && <SecuritySettings auth={auth} />}
  </div>;
}
