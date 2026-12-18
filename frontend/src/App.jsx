import { useEffect, useMemo, useState } from 'react';
import { Link, NavLink, Navigate, Route, Routes, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from './context/AuthContext.jsx';
import { api } from './services/api.js';
import {
  Alert,
  BrandMark,
  Empty,
  IncidentRow,
  PageTitle,
  Severity,
  Spinner,
  Status,
} from './components/Shared.jsx';

function Protected({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <Spinner />;
  return user ? children : <Navigate to="/login" replace />;
}
function Layout({ children }) {
  const { user, signOut } = useAuth();
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Link to="/" className="brand">
          <BrandMark />
          <span>
            <b>incidentdesk</b>
            <small>RESPONSE PLATFORM</small>
          </span>
        </Link>
        <div className="workspace-label">
          WORKSPACE <span className="live-dot" />
        </div>
        <nav className="nav">
          <NavLink end to="/">
            ⌂ <span>Overview</span>
          </NavLink>
          <NavLink to="/incidents">
            ◈ <span>Incidents</span>
          </NavLink>
          {user.role === 'admin' && (
            <NavLink to="/analytics">
              ▥ <span>Analytics</span>
            </NavLink>
          )}
        </nav>
        <div className="sidebar-bottom">
          <div className="user-avatar">
            {user.name
              .split(' ')
              .map((x) => x[0])
              .join('')
              .slice(0, 2)
              .toUpperCase()}
          </div>
          <div className="user-meta">
            <b>{user.name}</b>
            <small>{user.role}</small>
          </div>
          <button className="icon-button" title="Sign out" onClick={signOut}>
            ↗
          </button>
        </div>
      </aside>
      <main className="main-area">
        {children}
        <footer className="app-footer">
          <span>
            IncidentDesk <span className="muted">· Incident response, made clear.</span>
          </span>
          <span>All times shown in your local timezone</span>
        </footer>
      </main>
    </div>
  );
}
function LoginPage({ register = false }) {
  const { signIn, user } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  if (user) return <Navigate to="/" replace />;
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await signIn(register ? '/auth/register' : '/auth/login', form);
      navigate('/');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="auth-screen">
      <div className="auth-card">
        <Link to="/login" className="brand auth-brand">
          <BrandMark />
          <span>
            <b>incidentdesk</b>
            <small>RESPONSE PLATFORM</small>
          </span>
        </Link>
        <div className="auth-kicker">INCIDENT RESPONSE WORKSPACE</div>
        <h1>{register ? 'Create your account' : 'Welcome back'}</h1>
        <p className="auth-subtitle">
          {register
            ? 'Start documenting incidents with your team.'
            : 'Sign in to continue your response work.'}
        </p>
        <Alert>{error}</Alert>
        <form onSubmit={submit} className="form-stack">
          {register && (
            <label>
              Full name
              <input
                required
                minLength="2"
                maxLength="80"
                autoComplete="name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </label>
          )}
          <label>
            Email address
            <input
              required
              type="email"
              autoComplete="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </label>
          <label>
            Password
            <input
              required
              minLength={register ? 10 : 1}
              type="password"
              autoComplete={register ? 'new-password' : 'current-password'}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
            {register && <small className="hint">Use at least 10 characters.</small>}
          </label>
          <button className="button primary full" disabled={busy}>
            {busy ? 'Please wait…' : register ? 'Create account →' : 'Sign in →'}
          </button>
        </form>
        <p className="auth-switch">
          {register ? 'Already registered?' : 'New to IncidentDesk?'}{' '}
          <Link to={register ? '/login' : '/register'}>
            {register ? 'Sign in' : 'Create an account'}
          </Link>
        </p>
        <div className="auth-note">
          Self registration creates a responder account. Admin access is provisioned by the system
          operator.
        </div>
      </div>
      <div className="auth-footer">INCIDENT RESPONSE · POSTMORTEMS · LEARNING</div>
    </div>
  );
}
function Dashboard() {
  const { token, user } = useAuth();
  const [data, setData] = useState(null);
  const [items, setItems] = useState([]);
  const [error, setError] = useState('');
  useEffect(() => {
    let live = true;
    Promise.all([
      api('/incidents?limit=6', { token }),
      user.role === 'admin' ? api('/analytics/summary', { token }) : Promise.resolve(null),
    ])
      .then(([list, summary]) => {
        if (live) {
          setItems(list.items);
          setData(summary);
        }
      })
      .catch((e) => live && setError(e.message));
    return () => {
      live = false;
    };
  }, [token, user.role]);
  return (
    <>
      <PageTitle
        eyebrow="OPERATIONS / OVERVIEW"
        title={`Good to see you, ${user.name.split(' ')[0]}`}
        detail="A clear view of active response work across your services."
        action={
          <Link className="button primary" to="/incidents/new">
            ＋ New incident
          </Link>
        }
      />
      <Alert>{error}</Alert>
      <section className="metric-grid">
        {(data
          ? [
              ['Total incidents', data.total, '◈'],
              ['Active response', data.open, '◉'],
              ['Resolved', data.resolved, '✓'],
              ['Overdue actions', data.overdueActionItems, '⌁'],
            ]
          : [
              ['Incidents in your workspace', items.length, '◈'],
              ['Open', items.filter((i) => !['RESOLVED', 'CLOSED'].includes(i.status)).length, '◉'],
              ['Resolved', items.filter((i) => i.status === 'RESOLVED').length, '✓'],
              ['Closed', items.filter((i) => i.status === 'CLOSED').length, '⌁'],
            ]
        ).map(([label, value, icon]) => (
          <div className="metric" key={label}>
            <div className="metric-top">
              <span>{label}</span>
              <i>{icon}</i>
            </div>
            <strong>{value ?? '—'}</strong>
            <small>
              {data && label === 'Overdue actions' ? 'Needs attention' : 'Current workspace'}
            </small>
          </div>
        ))}
      </section>
      <div className="section-heading">
        <div>
          <div className="eyebrow">LIVE RESPONSE</div>
          <h2>Recent incidents</h2>
        </div>
        <Link to="/incidents" className="text-link">
          View all incidents ↗
        </Link>
      </div>
      {items.length ? (
        <div className="incident-list">
          {items.slice(0, 5).map((item) => (
            <IncidentRow item={item} key={item._id} />
          ))}
        </div>
      ) : error ? null : (
        <Empty
          title="No incidents yet"
          detail="Create an incident to start tracking an investigation."
          action={
            <Link className="button secondary" to="/incidents/new">
              Create incident
            </Link>
          }
        />
      )}
      <section className="tip-card">
        <div className="tip-icon">✳</div>
        <div>
          <b>Good incident records help teams learn.</b>
          <p>
            Capture decisions in the timeline as they happen, then turn the investigation into a
            shareable postmortem.
          </p>
        </div>
        <Link to="/incidents">Explore incidents →</Link>
      </section>
    </>
  );
}
function IncidentsPage() {
  const { token } = useAuth();
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [filters, setFilters] = useState({ search: '', status: '', severity: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let live = true;
    setLoading(true);
    const params = new URLSearchParams(Object.entries(filters).filter(([, v]) => v));
    api(`/incidents?${params}`, { token })
      .then((d) => {
        if (live) {
          setItems(d.items);
          setPagination(d.pagination);
          setError('');
        }
      })
      .catch((e) => live && setError(e.message))
      .finally(() => live && setLoading(false));
    return () => {
      live = false;
    };
  }, [filters, token]);
  return (
    <>
      <PageTitle
        eyebrow="OPERATIONS / INCIDENTS"
        title="Incidents"
        detail="Search, filter, and follow incidents across your services."
        action={
          <Link className="button primary" to="/incidents/new">
            ＋ New incident
          </Link>
        }
      />
      <div className="filter-bar">
        <label className="search-field">
          <span>⌕</span>
          <input
            placeholder="Search by title, service, or ID"
            value={filters.search}
            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
          />
        </label>
        <select
          value={filters.status}
          onChange={(e) => setFilters({ ...filters, status: e.target.value })}
        >
          <option value="">All statuses</option>
          {['OPEN', 'INVESTIGATING', 'IDENTIFIED', 'MITIGATED', 'RESOLVED', 'CLOSED'].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
        <select
          value={filters.severity}
          onChange={(e) => setFilters({ ...filters, severity: e.target.value })}
        >
          <option value="">All severities</option>
          {['SEV-1', 'SEV-2', 'SEV-3', 'SEV-4'].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </div>
      <Alert>{error}</Alert>
      {loading ? (
        <Spinner />
      ) : items.length ? (
        <>
          <div className="list-caption">
            Showing {items.length} of {pagination?.total ?? 0} incidents
          </div>
          <div className="incident-list">
            {items.map((item) => (
              <IncidentRow item={item} key={item._id} />
            ))}
          </div>
          {pagination?.pages > pagination?.page && (
            <button
              className="button secondary load-more"
              onClick={async () => {
                try {
                  const d = await api(
                    `/incidents?page=${pagination.page + 1}&${new URLSearchParams(Object.entries(filters).filter(([, v]) => v))}`,
                    { token },
                  );
                  setItems([...items, ...d.items]);
                  setPagination(d.pagination);
                } catch (e) {
                  setError(e.message);
                }
              }}
            >
              Load more
            </button>
          )}
        </>
      ) : (
        <Empty
          title="No matching incidents"
          detail="Try changing your filters or create a new incident."
          action={
            <Link className="button secondary" to="/incidents/new">
              Create incident
            </Link>
          }
        />
      )}
    </>
  );
}
function CreateIncidentPage() {
  const { token, user } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    title: '',
    description: '',
    service: '',
    severity: 'SEV-3',
    commander: '',
  });
  const [users, setUsers] = useState([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (user.role === 'admin')
      api('/users', { token })
        .then(setUsers)
        .catch(() => {});
  }, [token, user.role]);
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const payload = { ...form, commander: form.commander || undefined };
      const item = await api('/incidents', {
        token,
        method: 'POST',
        body: JSON.stringify(payload),
      });
      navigate(`/incidents/${item._id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <PageTitle
        eyebrow="OPERATIONS / INCIDENTS / NEW"
        title="Create an incident"
        detail="Record the known facts. You can add updates as the investigation develops."
      />
      <div className="form-card">
        <Alert>{error}</Alert>
        <form onSubmit={submit} className="form-stack">
          <label>
            Incident title
            <input
              required
              minLength="4"
              maxLength="160"
              placeholder="e.g. Elevated latency on payment API"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </label>
          <div className="two-col">
            <label>
              Service
              <input
                required
                minLength="2"
                maxLength="100"
                placeholder="e.g. Payments"
                value={form.service}
                onChange={(e) => setForm({ ...form, service: e.target.value })}
              />
            </label>
            <label>
              Severity
              <select
                value={form.severity}
                onChange={(e) => setForm({ ...form, severity: e.target.value })}
              >
                {['SEV-1', 'SEV-2', 'SEV-3', 'SEV-4'].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
          </div>
          {user.role === 'admin' && (
            <label>
              Incident commander
              <select
                value={form.commander}
                onChange={(e) => setForm({ ...form, commander: e.target.value })}
              >
                <option value="">Unassigned</option>
                {users.map((u) => (
                  <option key={u._id} value={u._id}>
                    {u.name} · {u.role}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label>
            Description
            <textarea
              required
              minLength="8"
              maxLength="5000"
              rows="5"
              placeholder="Describe the impact and symptoms observed so far."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </label>
          <div className="form-actions">
            <Link to="/incidents" className="button ghost">
              Cancel
            </Link>
            <button className="button primary" disabled={busy}>
              {busy ? 'Creating…' : 'Create incident →'}
            </button>
          </div>
        </form>
      </div>
    </>
  );
}
const sections = [
  ['overview', 'Overview'],
  ['timeline', 'Timeline'],
  ['root-cause', 'Root cause'],
  ['actions', 'Action items'],
  ['postmortem', 'Postmortem'],
  ['audit', 'Audit history'],
];
function IncidentDetailPage() {
  const { id, section = 'overview' } = useParams();
  const { token, user } = useAuth();
  const navigate = useNavigate();
  const [incident, setIncident] = useState(null);
  const [error, setError] = useState('');
  const [refresh, setRefresh] = useState(0);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let live = true;
    api(`/incidents/${id}`, { token })
      .then((x) => live && setIncident(x))
      .catch((e) => live && setError(e.message));
    return () => {
      live = false;
    };
  }, [id, token, refresh]);
  async function run(path, options = {}) {
    setBusy(true);
    setError('');
    try {
      await api(path, { token, ...options });
      setRefresh((n) => n + 1);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  if (error && !incident)
    return (
      <>
        <PageTitle eyebrow="INCIDENT" title="Unable to load incident" />
        <Alert>{error}</Alert>
        <Link className="button secondary" to="/incidents">
          Back to incidents
        </Link>
      </>
    );
  if (!incident) return <Spinner />;
  const tab = (name) => navigate(`/incidents/${id}/${name}`);
  return (
    <>
      <div className="detail-breadcrumb">
        <Link to="/incidents">Incidents</Link>
        <span>/</span>
        {incident.incidentNumber}
      </div>
      <PageTitle
        eyebrow={`${incident.incidentNumber} / ${incident.service}`}
        title={incident.title}
        detail={incident.description}
      />
      <div className="detail-meta">
        <Severity value={incident.severity} />
        <Status value={incident.status} />
        <span>Detected {new Date(incident.detectedAt).toLocaleString()}</span>
        {incident.commander?.name && <span>Commander: {incident.commander.name}</span>}
      </div>
      <Alert>{error}</Alert>
      <div className="tabs">
        {sections
          .filter(([key]) => key !== 'audit' || user.role === 'admin')
          .map(([key, label]) => (
            <button key={key} className={section === key ? 'active' : ''} onClick={() => tab(key)}>
              {label}
            </button>
          ))}
      </div>
      <div className="detail-content">
        {section === 'overview' && (
          <IncidentOverview
            incident={incident}
            busy={busy}
            onTransition={(status, note) =>
              run(`/incidents/${id}/transitions`, {
                method: 'POST',
                body: JSON.stringify({ status, note }),
              })
            }
          />
        )}
        {section === 'timeline' && (
          <TimelineSection
            id={id}
            token={token}
            refresh={refresh}
            onAdd={async (message) => {
              await api(`/incidents/${id}/timeline`, {
                token,
                method: 'POST',
                body: JSON.stringify({ message }),
              });
              setRefresh((n) => n + 1);
            }}
          />
        )}
        {section === 'root-cause' && (
          <RootCauseSection
            id={id}
            token={token}
            incident={incident}
            onSave={(body) =>
              run(`/incidents/${id}/root-cause`, { method: 'PATCH', body: JSON.stringify(body) })
            }
            busy={busy}
          />
        )}
        {section === 'actions' && (
          <ActionsSection
            id={id}
            token={token}
            refresh={refresh}
            onRefresh={() => setRefresh((n) => n + 1)}
          />
        )}
        {section === 'postmortem' && <PostmortemSection id={id} token={token} />}
        {section === 'audit' && user.role === 'admin' && (
          <AuditSection id={id} token={token} refresh={refresh} />
        )}
      </div>
    </>
  );
}
function IncidentOverview({ incident, busy, onTransition }) {
  const next =
    {
      OPEN: ['INVESTIGATING'],
      INVESTIGATING: ['IDENTIFIED', 'MITIGATED'],
      IDENTIFIED: ['INVESTIGATING', 'MITIGATED'],
      MITIGATED: ['INVESTIGATING', 'RESOLVED'],
      RESOLVED: ['CLOSED', 'INVESTIGATING'],
      CLOSED: [],
    }[incident.status] || [];
  const [status, setStatus] = useState(next[0] || '');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  async function submit() {
    if (!status) return;
    setError('');
    try {
      await onTransition(status, note);
      setNote('');
    } catch (e) {
      setError(e.message);
    }
  }
  return (
    <div className="detail-grid">
      <section className="content-card">
        <div className="card-heading">
          <div>
            <div className="eyebrow">INCIDENT SUMMARY</div>
            <h2>Response details</h2>
          </div>
          <span className="card-icon">◈</span>
        </div>
        <p className="description-text">{incident.description}</p>
        <div className="facts-grid">
          <div>
            <small>REPORTED BY</small>
            <strong>{incident.reporter?.name || 'Unknown'}</strong>
          </div>
          <div>
            <small>ACKNOWLEDGED</small>
            <strong>
              {incident.acknowledgedAt
                ? new Date(incident.acknowledgedAt).toLocaleString()
                : 'Not yet'}
            </strong>
          </div>
          <div>
            <small>LAST UPDATED</small>
            <strong>{new Date(incident.updatedAt).toLocaleString()}</strong>
          </div>
          <div>
            <small>RESOLVED</small>
            <strong>
              {incident.resolvedAt ? new Date(incident.resolvedAt).toLocaleString() : 'Not yet'}
            </strong>
          </div>
        </div>
      </section>
      <section className="content-card transition-card">
        <div className="eyebrow">WORKFLOW</div>
        <h2>Update status</h2>
        <p>Move the incident through an explicit, validated transition.</p>
        {next.length ? (
          <>
            <label>
              Next status
              <select value={status} onChange={(e) => setStatus(e.target.value)}>
                {next.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            <label>
              Transition note
              <textarea
                rows="3"
                placeholder={
                  status === 'MITIGATED'
                    ? 'Required: describe the mitigation'
                    : status === 'RESOLVED'
                      ? 'Required: describe the resolution'
                      : status === 'INVESTIGATING' && incident.status === 'RESOLVED'
                        ? 'Required: explain why it is reopened'
                        : 'Add context for the response timeline'
                }
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </label>
            <Alert>{error}</Alert>
            <button className="button primary full" disabled={busy} onClick={submit}>
              {busy ? 'Saving…' : `Move to ${status} →`}
            </button>
          </>
        ) : (
          <div className="closed-note">
            This incident is closed. No further status transitions are available.
          </div>
        )}
      </section>
      <section className="content-card wide-card">
        <div className="eyebrow">ROOT CAUSE</div>
        <h2>{incident.rootCause?.summary || 'Investigation still in progress'}</h2>
        <p>{incident.rootCause?.impact || 'Impact has not been documented yet.'}</p>
        <span className="category-label">{incident.rootCause?.category || 'Category not set'}</span>
      </section>
    </div>
  );
}
function TimelineSection({ id, token, refresh, onAdd }) {
  const [events, setEvents] = useState([]);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    api(`/incidents/${id}/timeline`, { token })
      .then(setEvents)
      .catch((e) => setError(e.message));
  }, [id, token, refresh]);
  async function submit(e) {
    e.preventDefault();
    try {
      await onAdd(text);
      setText('');
    } catch (e) {
      setError(e.message);
    }
  }
  return (
    <div className="two-panel">
      <section className="content-card">
        <div className="eyebrow">INVESTIGATION HISTORY</div>
        <h2>Timeline</h2>
        <Alert>{error}</Alert>
        {events.length ? (
          <div className="timeline">
            {events.map((event) => (
              <div className="timeline-event" key={event._id}>
                <span className={`timeline-dot ${event.type.toLowerCase()}`} />
                <div>
                  <div className="event-top">
                    <b>{event.type.replace('_', ' ')}</b>
                    <time>{new Date(event.createdAt).toLocaleString()}</time>
                  </div>
                  <p>{event.message}</p>
                  <small>{event.author?.name || 'System'}</small>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <Empty
            title="No timeline entries"
            detail="The incident history will appear here as your team responds."
          />
        )}
      </section>
      <section className="content-card">
        <div className="eyebrow">ADD CONTEXT</div>
        <h2>Investigation note</h2>
        <form className="form-stack" onSubmit={submit}>
          <label>
            Update
            <textarea
              rows="5"
              required
              minLength="2"
              maxLength="2000"
              placeholder="What did you observe or try?"
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
          </label>
          <button className="button primary">Add to timeline →</button>
        </form>
      </section>
    </div>
  );
}
function RootCauseSection({ id, token, incident, onSave, busy }) {
  const existing = incident.rootCause || {};
  const [form, setForm] = useState({
    summary: existing.summary || '',
    category: existing.category || '',
    contributingFactors: (existing.contributingFactors || []).join('\n'),
    impact: existing.impact || '',
    resolutionNote: existing.resolutionNote || '',
    lessonsLearned: existing.lessonsLearned || '',
  });
  const [error, setError] = useState('');
  async function submit(e) {
    e.preventDefault();
    setError('');
    try {
      await onSave({
        ...form,
        contributingFactors: form.contributingFactors
          .split('\n')
          .map((x) => x.trim())
          .filter(Boolean),
      });
    } catch (e) {
      setError(e.message);
    }
  }
  return (
    <section className="content-card">
      <div className="eyebrow">POST-INCIDENT LEARNING</div>
      <h2>Root cause & impact</h2>
      <p className="card-intro">
        Capture what the team learned. These details are included in the generated postmortem.
      </p>
      <Alert>{error}</Alert>
      <form className="form-stack" onSubmit={submit}>
        <label>
          Root cause summary
          <textarea
            rows="3"
            maxLength="2000"
            placeholder="What underlying condition caused the incident?"
            value={form.summary}
            onChange={(e) => setForm({ ...form, summary: e.target.value })}
          />
        </label>
        <div className="two-col">
          <label>
            Category
            <input
              maxLength="100"
              placeholder="e.g. Configuration"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            />
          </label>
          <label>
            Impact
            <textarea
              rows="2"
              maxLength="2000"
              placeholder="Who or what was affected?"
              value={form.impact}
              onChange={(e) => setForm({ ...form, impact: e.target.value })}
            />
          </label>
        </div>
        <label>
          Contributing factors <small className="hint">One per line</small>
          <textarea
            rows="3"
            placeholder="Deploy process lacked a validation step"
            value={form.contributingFactors}
            onChange={(e) => setForm({ ...form, contributingFactors: e.target.value })}
          />
        </label>
        <div className="two-col">
          <label>
            Resolution note
            <textarea
              rows="3"
              value={form.resolutionNote}
              onChange={(e) => setForm({ ...form, resolutionNote: e.target.value })}
            />
          </label>
          <label>
            Lessons learned
            <textarea
              rows="3"
              value={form.lessonsLearned}
              onChange={(e) => setForm({ ...form, lessonsLearned: e.target.value })}
            />
          </label>
        </div>
        <div className="form-actions">
          <button className="button primary" disabled={busy}>
            {busy ? 'Saving…' : 'Save documentation →'}
          </button>
        </div>
      </form>
    </section>
  );
}
function ActionsSection({ id, token, refresh, onRefresh }) {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState({
    title: '',
    description: '',
    priority: 'MEDIUM',
    dueDate: '',
    owner: '',
  });
  const [error, setError] = useState('');
  useEffect(() => {
    api(`/incidents/${id}/action-items`, { token })
      .then(setItems)
      .catch((e) => setError(e.message));
  }, [id, token, refresh]);
  useEffect(() => {
    if (user.role === 'admin')
      api('/users', { token })
        .then(setUsers)
        .catch(() => {});
  }, [token, user.role]);
  async function create(e) {
    e.preventDefault();
    try {
      await api(`/incidents/${id}/action-items`, {
        token,
        method: 'POST',
        body: JSON.stringify({
          ...form,
          dueDate: form.dueDate || undefined,
          owner: form.owner || undefined,
        }),
      });
      setForm({ title: '', description: '', priority: 'MEDIUM', dueDate: '', owner: '' });
      onRefresh();
    } catch (e) {
      setError(e.message);
    }
  }
  async function toggle(item) {
    try {
      await api(`/action-items/${item._id}`, {
        token,
        method: 'PATCH',
        body: JSON.stringify({ status: item.status === 'DONE' ? 'TODO' : 'DONE' }),
      });
      onRefresh();
    } catch (e) {
      setError(e.message);
    }
  }
  return (
    <div className="two-panel">
      <section className="content-card">
        <div className="eyebrow">FOLLOW-THROUGH</div>
        <h2>
          Corrective actions <span className="count-badge">{items.length}</span>
        </h2>
        <Alert>{error}</Alert>
        {items.length ? (
          <div className="action-list">
            {items.map((item) => (
              <div className="action-item" key={item._id}>
                <button
                  className={`check-button ${item.status === 'DONE' ? 'checked' : ''}`}
                  onClick={() => toggle(item)}
                  aria-label="Toggle completed"
                >
                  {item.status === 'DONE' ? '✓' : ''}
                </button>
                <div className="action-main">
                  <b className={item.status === 'DONE' ? 'done' : ''}>{item.title}</b>
                  <span>
                    {item.owner?.name || 'Unassigned'} · {item.priority}
                    {item.dueDate ? ` · Due ${new Date(item.dueDate).toLocaleDateString()}` : ''}
                  </span>
                  {item.description && <small>{item.description}</small>}
                </div>
                <Status value={item.status} />
              </div>
            ))}
          </div>
        ) : (
          <Empty
            title="No actions tracked"
            detail="Add corrective work so the team can follow up after resolution."
          />
        )}
      </section>
      <section className="content-card">
        <div className="eyebrow">NEW ACTION ITEM</div>
        <h2>Track follow-up</h2>
        <form className="form-stack" onSubmit={create}>
          <label>
            Task title
            <input
              required
              minLength="3"
              maxLength="160"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </label>
          <label>
            Description
            <textarea
              rows="3"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </label>
          <div className="two-col">
            <label>
              Priority
              <select
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value })}
              >
                {['LOW', 'MEDIUM', 'HIGH'].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            <label>
              Due date
              <input
                type="date"
                value={form.dueDate}
                onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
              />
            </label>
          </div>
          {user.role === 'admin' && (
            <label>
              Owner
              <select
                value={form.owner}
                onChange={(e) => setForm({ ...form, owner: e.target.value })}
              >
                <option value="">Assign to me</option>
                {users.map((u) => (
                  <option key={u._id} value={u._id}>
                    {u.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          <button className="button primary">Add action item →</button>
        </form>
      </section>
    </div>
  );
}
function PostmortemSection({ id, token }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    api(`/incidents/${id}/postmortem`, { token })
      .then(setData)
      .catch((e) => setError(e.message));
  }, [id, token]);
  async function download() {
    if (!data) return;
    const blob = new Blob([data.markdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${data.incidentNumber}-postmortem.md`;
    a.click();
    URL.revokeObjectURL(url);
  }
  return (
    <section className="content-card">
      <div className="report-header">
        <div>
          <div className="eyebrow">GENERATED FROM INCIDENT RECORDS</div>
          <h2>Postmortem report</h2>
          <p className="card-intro">
            This report reflects currently documented information; missing details are marked
            explicitly.
          </p>
        </div>
        <button className="button secondary" disabled={!data} onClick={download}>
          ↓ Download Markdown
        </button>
      </div>
      <Alert>{error}</Alert>
      {data ? <pre className="markdown-preview">{data.markdown}</pre> : <Spinner />}
    </section>
  );
}
function AuditSection({ id, token, refresh }) {
  const [rows, setRows] = useState([]);
  const [error, setError] = useState('');
  useEffect(() => {
    api(`/incidents/${id}/audit`, { token })
      .then(setRows)
      .catch((e) => setError(e.message));
  }, [id, token, refresh]);
  return (
    <section className="content-card">
      <div className="eyebrow">APPEND-ONLY HISTORY</div>
      <h2>Audit history</h2>
      <Alert>{error}</Alert>
      {rows.length ? (
        <div className="audit-list">
          {rows.map((row) => (
            <div className="audit-row" key={row._id}>
              <div>
                <b>{row.action.replaceAll('_', ' ')}</b>
                <span>
                  {row.actor?.name || 'System'} · {new Date(row.createdAt).toLocaleString()}
                </span>
              </div>
              <details>
                <summary>View recorded changes</summary>
                <pre>{JSON.stringify(row.changes, null, 2)}</pre>
              </details>
            </div>
          ))}
        </div>
      ) : (
        !error && <Empty title="No audit records" detail="System changes will be recorded here." />
      )}
    </section>
  );
}
function AnalyticsPage() {
  const { token } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    api('/analytics/summary', { token })
      .then(setData)
      .catch((e) => setError(e.message));
  }, [token]);
  return (
    <>
      <PageTitle
        eyebrow="OPERATIONS / ANALYTICS"
        title="Incident analytics"
        detail="A simple view of incident volume and response outcomes."
      />
      <Alert>{error}</Alert>
      {!data && !error ? (
        <Spinner />
      ) : (
        data && (
          <>
            <section className="metric-grid">
              {[
                ['Total incidents', data.total],
                ['Open', data.open],
                ['Resolved', data.resolved],
                ['Avg. resolution hours', data.averageResolutionHours],
              ].map(([label, value]) => (
                <div className="metric" key={label}>
                  <span>{label}</span>
                  <strong>{value}</strong>
                  <small>All accessible incidents</small>
                </div>
              ))}
            </section>
            <div className="detail-grid analytics-grid">
              <section className="content-card">
                <div className="eyebrow">SEVERITY</div>
                <h2>By severity</h2>
                {Object.entries(data.bySeverity).map(([key, val]) => (
                  <div className="bar-row" key={key}>
                    <span>{key}</span>
                    <div className="bar-track">
                      <i
                        style={{
                          width: `${Math.max(0, data.total ? (val / data.total) * 100 : 0)}%`,
                        }}
                      />
                    </div>
                    <b>{val}</b>
                  </div>
                ))}
              </section>
              <section className="content-card">
                <div className="eyebrow">SERVICES</div>
                <h2>By service</h2>
                {Object.entries(data.byService).length ? (
                  Object.entries(data.byService).map(([key, val]) => (
                    <div className="bar-row" key={key}>
                      <span>{key}</span>
                      <div className="bar-track">
                        <i
                          style={{
                            width: `${Math.max(0, data.total ? (val / data.total) * 100 : 0)}%`,
                          }}
                        />
                      </div>
                      <b>{val}</b>
                    </div>
                  ))
                ) : (
                  <p className="muted">No service data yet.</p>
                )}
              </section>
              <section className="content-card wide-card">
                <div className="eyebrow">LAST 28 DAYS</div>
                <h2>Incident creation trend</h2>
                {data.trends.length ? (
                  <div className="trend-list">
                    {data.trends.map((x) => (
                      <span key={x.date}>
                        {x.date.slice(5)} <b>{x.count}</b>
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="muted">No incidents created in this period.</p>
                )}
                <div className="analytics-foot">
                  {data.closed} closed incidents · {data.overdueActionItems} overdue action items
                </div>
              </section>
            </div>
          </>
        )
      )}
    </>
  );
}
export default function App() {
  const { user, loading } = useAuth();
  if (loading) return <Spinner />;
  const guarded = (page) => (
    <Protected>
      <Layout>{page}</Layout>
    </Protected>
  );
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<LoginPage register />} />
      <Route path="/" element={guarded(<Dashboard />)} />
      <Route path="/incidents" element={guarded(<IncidentsPage />)} />
      <Route path="/incidents/new" element={guarded(<CreateIncidentPage />)} />
      <Route path="/incidents/:id/:section?" element={guarded(<IncidentDetailPage />)} />
      <Route
        path="/analytics"
        element={guarded(user?.role === 'admin' ? <AnalyticsPage /> : <Navigate to="/" replace />)}
      />
      <Route path="*" element={<Navigate to={user ? '/' : '/login'} replace />} />
    </Routes>
  );
}
