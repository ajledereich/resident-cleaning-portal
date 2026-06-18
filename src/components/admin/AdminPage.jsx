import React, { useState, useEffect, useRef, useCallback } from 'react';
import './AdminPage.css';

const TOKEN_KEY = 'adminToken';
const getToken  = () => localStorage.getItem(TOKEN_KEY);
const adminFetch = (url, opts = {}) => fetch(url, {
  ...opts,
  headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getToken()}`, ...opts.headers },
});

// ── Icons ─────────────────────────────────────────────────────
const Icon = ({ d, size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);
const BuildingIcon  = () => <Icon size={16} d="M3 21h18M3 7l9-4 9 4M4 7v14M20 7v14M8 21v-4h8v4M8 11h.01M12 11h.01M16 11h.01M8 15h.01M16 15h.01" />;
const ResidentsIcon = () => <Icon size={16} d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 7a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />;
const UploadIcon    = () => <Icon size={32} d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12" />;
const LogoutIcon    = () => <Icon size={14} d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />;
const SortAsc       = () => <Icon size={12} d="M12 5v14M5 12l7-7 7 7" />;
const SortDesc      = () => <Icon size={12} d="M12 5v14M19 12l-7 7-7-7" />;
const SortNone      = () => <Icon size={12} d="M8 9l4-4 4 4M16 15l-4 4-4-4" />;

// ── Confirm modal ─────────────────────────────────────────────
function ConfirmModal({ config, onConfirm, onCancel }) {
  if (!config) return null;
  const isDeactivate = !config.newState;
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <div className="modal-box">
        <div className={`modal-icon-wrap ${isDeactivate ? 'warn' : 'ok'}`}>
          <Icon size={22} d={isDeactivate
            ? 'M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0zM12 9v4M12 17h.01'
            : 'M22 11.08V12a10 10 0 1 1-5.93-9.14M22 4L12 14.01l-3-3'
          } />
        </div>
        <h2 id="modal-title" className="modal-title">
          {isDeactivate ? 'Confirm deactivation' : 'Confirm activation'}
        </h2>
        <p className="modal-body">{config.message}</p>
        {isDeactivate && config.cascade && (
          <div className="modal-warning">
            All residents in this building will also be deactivated and lose portal access immediately.
          </div>
        )}
        <div className="modal-actions">
          <button className="modal-btn-cancel" onClick={onCancel}>Cancel</button>
          <button className={`modal-btn-confirm ${isDeactivate ? 'deactivate' : 'activate'}`} onClick={onConfirm}>
            {isDeactivate ? 'Yes, deactivate' : 'Yes, activate'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── useSortFilter hook ────────────────────────────────────────
function useSortFilter(data, searchKeys) {
  const [search, setSearch]   = useState('');
  const [sortCol, setSortCol] = useState('');
  const [sortDir, setSortDir] = useState('asc');
  const [statusFilter, setStatusFilter] = useState('all');

  const handleSort = col => {
    if (sortCol === col) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortCol(col); setSortDir('asc'); }
  };

  const filtered = data
    .filter(row => {
      if (statusFilter === 'active')   return row.IsActive;
      if (statusFilter === 'inactive') return !row.IsActive;
      return true;
    })
    .filter(row => {
      if (!search) return true;
      const q = search.toLowerCase();
      return searchKeys.some(k => String(row[k] ?? '').toLowerCase().includes(q));
    })
    .sort((a, b) => {
      if (!sortCol) return 0;
      const av = String(a[sortCol] ?? '').toLowerCase();
      const bv = String(b[sortCol] ?? '').toLowerCase();
      return sortDir === 'asc' ? av.localeCompare(bv) : bv.localeCompare(av);
    });

  const SortIcon = ({ col }) => {
    if (sortCol !== col) return <span className="sort-icon"><SortNone /></span>;
    return <span className="sort-icon active">{sortDir === 'asc' ? <SortAsc /> : <SortDesc />}</span>;
  };

  const Th = ({ col, children, style }) => (
    <th onClick={() => handleSort(col)} className="sortable-th" style={style}>
      <span className="th-inner">{children}<SortIcon col={col} /></span>
    </th>
  );

  return { search, setSearch, statusFilter, setStatusFilter, filtered, Th };
}

// ── Toggle button ─────────────────────────────────────────────
function ToggleBtn({ isActive, onToggle, loading }) {
  return (
    <button onClick={onToggle} disabled={loading} className={`admin-toggle-btn ${isActive ? 'active' : 'inactive'}`}>
      {loading ? '…' : isActive ? 'Deactivate' : 'Activate'}
    </button>
  );
}

// ── Admin login ───────────────────────────────────────────────
function AdminLogin({ onLogin }) {
  const [form, setForm]     = useState({ username: '', password: '' });
  const [error, setError]   = useState('');
  const [loading, setLoading] = useState(false);
  const set = f => e => setForm(p => ({ ...p, [f]: e.target.value }));

  const submit = async e => {
    e.preventDefault(); setLoading(true); setError('');
    try {
      const res  = await fetch('/api/admin/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) });
      const data = await res.json();
      if (!res.ok) { setError(data.error); return; }
      localStorage.setItem(TOKEN_KEY, data.token);
      onLogin();
    } catch { setError('Cannot connect to server.'); }
    finally   { setLoading(false); }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#F1EFE8', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif' }}>
      <div style={{ background: '#fff', borderRadius: 20, border: '0.5px solid #e0ddd6', padding: '2.5rem 2rem', width: '100%', maxWidth: 380 }}>
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <div style={{ width: 48, height: 48, borderRadius: 12, background: '#F5E8A3', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 12px', color: '#7A6200', fontSize: 22 }}>⚙</div>
          <h1 style={{ fontSize: '1.15rem', fontWeight: 500, color: '#2C2C2A', marginBottom: 4 }}>Admin portal</h1>
          <p style={{ fontSize: '0.8rem', color: '#6b6b63' }}>Leasing office access only</p>
        </div>
        <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="admin-form-group"><label>Username</label><input type="text" value={form.username} onChange={set('username')} required autoComplete="username" /></div>
          <div className="admin-form-group"><label>Password</label><input type="password" value={form.password} onChange={set('password')} required autoComplete="current-password" /></div>
          {error && <div className="admin-error">{error}</div>}
          <button type="submit" className="admin-btn" disabled={loading} style={{ marginTop: 8 }}>{loading ? 'Signing in…' : 'Sign in'}</button>
        </form>
      </div>
    </div>
  );
}

// ── Buildings panel ───────────────────────────────────────────
function BuildingsPanel() {
  const [buildings, setBuildings] = useState([]);
  const [form, setForm]           = useState({ buildingCode: '', buildingName: '', address: '', city: '', stateCode: '', zipCode: '' });
  const [error, setError]         = useState('');
  const [success, setSuccess]     = useState('');
  const [toggling, setToggling]   = useState({});
  const [modal, setModal]         = useState(null);
  const set = f => e => setForm(p => ({ ...p, [f]: e.target.value }));

  const { search, setSearch, statusFilter, setStatusFilter, filtered, Th } =
    useSortFilter(buildings, ['BuildingCode', 'BuildingName', 'City', 'StateCode']);

  const loadBuildings = useCallback(() => {
    adminFetch('/api/admin/buildings').then(r => r.json()).then(setBuildings).catch(() => {});
  }, []);
  useEffect(loadBuildings, [loadBuildings, success]);

  const submit = async e => {
    e.preventDefault(); setError(''); setSuccess('');
    const res  = await adminFetch('/api/admin/buildings', { method: 'POST', body: JSON.stringify(form) });
    const data = await res.json();
    if (!res.ok) { setError(data.error); return; }
    setSuccess(`Building "${data.BuildingName}" created.`);
    setForm({ buildingCode: '', buildingName: '', address: '', city: '', stateCode: '', zipCode: '' });
  };

  const requestToggle = b => setModal({
    newState: !b.IsActive,
    cascade:  b.IsActive,
    message:  b.IsActive
      ? `Deactivate "${b.BuildingName}"? Residents will lose portal access immediately.`
      : `Activate "${b.BuildingName}"? Staff will need to manually re-activate individual residents.`,
    target: b,
  });

  const confirmToggle = async () => {
    const { target, newState } = modal;
    setModal(null);
    setToggling(t => ({ ...t, [target.BuildingId]: true }));
    await adminFetch(`/api/admin/buildings/${target.BuildingId}/status`, { method: 'PATCH', body: JSON.stringify({ isActive: newState }) });
    setToggling(t => ({ ...t, [target.BuildingId]: false }));
    loadBuildings();
  };

  return (
    <>
      <ConfirmModal config={modal} onConfirm={confirmToggle} onCancel={() => setModal(null)} />

      <div className="admin-card">
        <div className="admin-card-title"><BuildingIcon />Add building</div>
        <form onSubmit={submit}>
          <div className="admin-form-grid">
            <div className="admin-form-group"><label>Building code</label><input placeholder="e.g. THE-GRAND" value={form.buildingCode} onChange={set('buildingCode')} required /></div>
            <div className="admin-form-group"><label>Building name</label><input placeholder="e.g. The Grand Residences" value={form.buildingName} onChange={set('buildingName')} required /></div>
            <div className="admin-form-group full"><label>Street address</label><input placeholder="100 Park Avenue" value={form.address} onChange={set('address')} required /></div>
            <div className="admin-form-group"><label>City</label><input value={form.city} onChange={set('city')} required /></div>
            <div className="admin-form-group"><label>State</label><input maxLength={2} placeholder="NY" value={form.stateCode} onChange={set('stateCode')} required /></div>
            <div className="admin-form-group"><label>ZIP code</label><input value={form.zipCode} onChange={set('zipCode')} required /></div>
          </div>
          {error   && <div className="admin-error" style={{ marginTop: 10 }}>{error}</div>}
          {success && <div className="upload-result success" style={{ marginTop: 10 }}>{success}</div>}
          <div style={{ marginTop: 14 }}><button type="submit" className="admin-btn">Add building</button></div>
        </form>
      </div>

      {buildings.length > 0 && (
        <div className="admin-card">
          <div className="admin-card-title"><BuildingIcon />Buildings ({filtered.length}{filtered.length !== buildings.length ? ` of ${buildings.length}` : ''})</div>

          {/* Filters */}
          <div className="table-filters">
            <input className="filter-search" placeholder="Search buildings…" value={search} onChange={e => setSearch(e.target.value)} />
            <select className="filter-select" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
              <option value="all">All statuses</option>
              <option value="active">Active only</option>
              <option value="inactive">Inactive only</option>
            </select>
          </div>

          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <Th col="BuildingCode">Code</Th>
                  <Th col="BuildingName">Name</Th>
                  <Th col="City">City</Th>
                  <Th col="StateCode">State</Th>
                  <Th col="UnitCount" style={{ textAlign: 'right' }}>Units</Th>
                  <Th col="IsActive">Status</Th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0
                  ? <tr><td colSpan={7} style={{ textAlign: 'center', color: '#9a9a90', padding: '1.5rem' }}>No buildings match your filters.</td></tr>
                  : filtered.map(b => (
                    <tr key={b.BuildingId} style={{ opacity: b.IsActive ? 1 : 0.55 }}>
                      <td>{b.BuildingCode}</td>
                      <td>{b.BuildingName}</td>
                      <td>{b.City}</td>
                      <td>{b.StateCode}</td>
                      <td style={{ textAlign: 'right' }}>{b.UnitCount}</td>
                      <td>{b.IsActive ? <span className="badge-activated">Active</span> : <span className="badge-inactive">Inactive</span>}</td>
                      <td><ToggleBtn isActive={b.IsActive} loading={toggling[b.BuildingId]} onToggle={() => requestToggle(b)} /></td>
                    </tr>
                  ))
                }
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  );
}

// ── Residents panel ───────────────────────────────────────────
function ResidentsPanel() {
  const [residents, setResidents]         = useState([]);
  const [result, setResult]               = useState(null);
  const [dragOver, setDragOver]           = useState(false);
  const [uploading, setUploading]         = useState(false);
  const [toggling, setToggling]           = useState({});
  const [modal, setModal]                 = useState(null);
  const [portalFilter, setPortalFilter]   = useState('all');
  const [singleForm, setSingleForm]       = useState({ firstName: '', lastName: '', email: '', phone: '', unitNumber: '', buildingCode: '', leaseStart: '', leaseEnd: '' });
  const [singleError, setSingleError]     = useState('');
  const [singleSuccess, setSingleSuccess] = useState('');
  const fileRef = useRef();
  const setSingle = f => e => setSingleForm(p => ({ ...p, [f]: e.target.value }));

  const { search, setSearch, statusFilter, setStatusFilter, filtered: baseFiltered, Th } =
    useSortFilter(residents, ['FirstName', 'LastName', 'Email', 'BuildingName', 'UnitNumber']);

  const filtered = baseFiltered.filter(r => {
    if (portalFilter === 'activated') return r.IsActivated;
    if (portalFilter === 'pending')   return !r.IsActivated;
    return true;
  });

  const loadResidents = useCallback(() => {
    adminFetch('/api/admin/residents').then(r => r.json()).then(setResidents).catch(() => {});
  }, []);
  useEffect(loadResidents, [loadResidents, singleSuccess, result]);

  const requestToggle = r => setModal({
    newState: !r.IsActive,
    cascade:  false,
    message:  r.IsActive
      ? `Deactivate ${r.FirstName} ${r.LastName} (${r.Email})? They will lose portal access immediately.`
      : `Activate ${r.FirstName} ${r.LastName} (${r.Email})?`,
    target: r,
  });

  const confirmToggle = async () => {
    const { target, newState } = modal;
    setModal(null);
    setToggling(t => ({ ...t, [target.ResidentId]: true }));
    await adminFetch(`/api/admin/residents/${target.ResidentId}/status`, { method: 'PATCH', body: JSON.stringify({ isActive: newState }) });
    setToggling(t => ({ ...t, [target.ResidentId]: false }));
    loadResidents();
  };

  const uploadFile = async file => {
    if (!file) return;
    setUploading(true); setResult(null);
    const fd = new FormData();
    fd.append('file', file);
    const res  = await fetch('/api/admin/residents/upload', { method: 'POST', headers: { Authorization: `Bearer ${getToken()}` }, body: fd });
    const data = await res.json();
    setResult(data); setUploading(false);
  };

  const onDrop = e => { e.preventDefault(); setDragOver(false); uploadFile(e.dataTransfer.files[0]); };

  const submitSingle = async e => {
    e.preventDefault(); setSingleError(''); setSingleSuccess('');
    const res  = await adminFetch('/api/admin/residents', { method: 'POST', body: JSON.stringify(singleForm) });
    const data = await res.json();
    if (!res.ok) { setSingleError(data.error); return; }
    setSingleSuccess(`${singleForm.firstName} ${singleForm.lastName} added to unit ${singleForm.unitNumber}.`);
    setSingleForm({ firstName: '', lastName: '', email: '', phone: '', unitNumber: '', buildingCode: '', leaseStart: '', leaseEnd: '' });
  };

  return (
    <>
      <ConfirmModal config={modal} onConfirm={confirmToggle} onCancel={() => setModal(null)} />

      {/* CSV Upload */}
      <div className="admin-card">
        <div className="admin-card-title"><UploadIcon />Upload residents via CSV</div>
        <div
          className={`upload-zone${dragOver ? ' drag-over' : ''}`}
          onDragOver={e => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={onDrop}
          onClick={() => fileRef.current.click()}
        >
          <div style={{ display: 'flex', justifyContent: 'center' }}><UploadIcon /></div>
          <p>{uploading ? 'Uploading…' : 'Drop CSV here or click to browse'}</p>
          <span>Required columns: FirstName, LastName, Email, Phone, UnitNumber, BuildingCode, LeaseStart</span>
          <input ref={fileRef} type="file" accept=".csv" style={{ display: 'none' }} onChange={e => uploadFile(e.target.files[0])} />
        </div>
        <div style={{ marginTop: 10, fontSize: '0.8rem', color: '#9a9a90', display: 'flex', alignItems: 'center', gap: 6 }}>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#D4AF37" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>
          </svg>
          <a href="/sample-residents.csv" download="sample-residents.csv" style={{ color: '#D4AF37', textDecoration: 'none', fontWeight: 500 }}>
            Download sample CSV template
          </a>
          <span>— edit with your residents and upload</span>
        </div>
        {result && (
          <div className={`upload-result ${result.errors?.length && !result.inserted ? 'error' : 'success'}`}>
            <strong>{result.inserted} residents imported.</strong>
            {result.skipped > 0 && <> {result.skipped} skipped.</>}
            {result.errors?.length > 0 && <ul style={{ margin: '6px 0 0 16px' }}>{result.errors.map((e, i) => <li key={i}>{e}</li>)}</ul>}
          </div>
        )}
      </div>

      {/* Add single resident */}
      <div className="admin-card">
        <div className="admin-card-title"><ResidentsIcon />Add single resident</div>
        <form onSubmit={submitSingle}>
          <div className="admin-form-grid">
            <div className="admin-form-group"><label>First name</label><input value={singleForm.firstName} onChange={setSingle('firstName')} required /></div>
            <div className="admin-form-group"><label>Last name</label><input value={singleForm.lastName} onChange={setSingle('lastName')} required /></div>
            <div className="admin-form-group"><label>Email</label><input type="email" value={singleForm.email} onChange={setSingle('email')} required /></div>
            <div className="admin-form-group"><label>Phone (optional)</label><input value={singleForm.phone} onChange={setSingle('phone')} /></div>
            <div className="admin-form-group"><label>Building code</label><input placeholder="e.g. THE-GRAND" value={singleForm.buildingCode} onChange={setSingle('buildingCode')} required /></div>
            <div className="admin-form-group"><label>Unit number</label><input placeholder="e.g. 202" value={singleForm.unitNumber} onChange={setSingle('unitNumber')} required /></div>
            <div className="admin-form-group"><label>Lease start</label><input type="date" value={singleForm.leaseStart} onChange={setSingle('leaseStart')} required /></div>
            <div className="admin-form-group"><label>Lease end (optional)</label><input type="date" value={singleForm.leaseEnd} onChange={setSingle('leaseEnd')} /></div>
          </div>
          {singleError   && <div className="admin-error" style={{ marginTop: 10 }}>{singleError}</div>}
          {singleSuccess && <div className="upload-result success" style={{ marginTop: 10 }}>{singleSuccess}</div>}
          <div style={{ marginTop: 14 }}><button type="submit" className="admin-btn">Add resident</button></div>
        </form>
      </div>

      {/* Residents table */}
      {residents.length > 0 && (
        <div className="admin-card">
          <div className="admin-card-title">
            <ResidentsIcon />All residents ({filtered.length}{filtered.length !== residents.length ? ` of ${residents.length}` : ''})
          </div>

          {/* Filters */}
          <div className="table-filters">
            <input className="filter-search" placeholder="Search name, email, building…" value={search} onChange={e => setSearch(e.target.value)} />
            <select className="filter-select" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
              <option value="all">All statuses</option>
              <option value="active">Active only</option>
              <option value="inactive">Inactive only</option>
            </select>
            <select className="filter-select" value={portalFilter} onChange={e => setPortalFilter(e.target.value)}>
              <option value="all">All portal</option>
              <option value="activated">Activated</option>
              <option value="pending">Pending</option>
            </select>
          </div>

          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <Th col="LastName">Name</Th>
                  <Th col="Email">Email</Th>
                  <Th col="BuildingName">Building</Th>
                  <Th col="UnitNumber">Unit</Th>
                  <Th col="LeaseStart">Lease start</Th>
                  <Th col="IsActivated">Portal</Th>
                  <Th col="IsActive">Status</Th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0
                  ? <tr><td colSpan={8} style={{ textAlign: 'center', color: '#9a9a90', padding: '1.5rem' }}>No residents match your filters.</td></tr>
                  : filtered.map(r => (
                    <tr key={r.ResidentId} style={{ opacity: r.IsActive ? 1 : 0.55 }}>
                      <td>{r.FirstName} {r.LastName}</td>
                      <td>{r.Email}</td>
                      <td>{r.BuildingName}</td>
                      <td>{r.UnitNumber}</td>
                      <td>{r.LeaseStart?.split('T')[0]}</td>
                      <td>{r.IsActivated ? <span className="badge-activated">Activated</span> : <span className="badge-pending">Pending</span>}</td>
                      <td>{r.IsActive    ? <span className="badge-activated">Active</span>    : <span className="badge-inactive">Inactive</span>}</td>
                      <td><ToggleBtn isActive={r.IsActive} loading={toggling[r.ResidentId]} onToggle={() => requestToggle(r)} /></td>
                    </tr>
                  ))
                }
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  );
}

// ── Main admin page ───────────────────────────────────────────
export default function AdminPage() {
  const [authed, setAuthed]   = useState(!!getToken());
  const [section, setSection] = useState('buildings');

  if (!authed) return <AdminLogin onLogin={() => setAuthed(true)} />;

  const signOut = () => { localStorage.removeItem(TOKEN_KEY); setAuthed(false); };

  const navItems = [
    { id: 'buildings', label: 'Buildings', icon: <BuildingIcon /> },
    { id: 'residents', label: 'Residents', icon: <ResidentsIcon /> },
  ];

  return (
    <div className="admin-layout">
      <aside className="admin-sidebar">
        <div className="admin-sidebar-logo">
          <h2>Admin portal</h2>
          <p>Leasing office</p>
          <div className="admin-gold-bar" />
        </div>
        <nav className="admin-nav">
          {navItems.map(item => (
            <button key={item.id} className={`admin-nav-btn${section === item.id ? ' active' : ''}`} onClick={() => setSection(item.id)}>
              {item.icon}{item.label}
            </button>
          ))}
        </nav>
        <div className="admin-signout">
          <button onClick={signOut}><LogoutIcon />Sign out</button>
        </div>
      </aside>

      <div className="admin-main">
        <div className="admin-topbar">
          <h1>{navItems.find(n => n.id === section)?.label}</h1>
          <span>Admin</span>
        </div>
        <div className="admin-content">
          {section === 'buildings' && <BuildingsPanel />}
          {section === 'residents' && <ResidentsPanel />}
        </div>
      </div>
    </div>
  );
}
