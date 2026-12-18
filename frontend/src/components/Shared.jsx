import { Link } from 'react-router-dom';
export function BrandMark() {
  return <span className="brand-mark">ID</span>;
}
export function Spinner() {
  return (
    <div className="spinner-wrap">
      <span className="spinner" />
      Loading…
    </div>
  );
}
export function Alert({ children, tone = 'error' }) {
  return children ? <div className={`alert ${tone}`}>{children}</div> : null;
}
export function Empty({ title, detail, action }) {
  return (
    <div className="empty">
      <span className="empty-icon">◌</span>
      <h3>{title}</h3>
      <p>{detail}</p>
      {action}
    </div>
  );
}
export function Status({ value }) {
  return <span className={`pill status-${value?.toLowerCase()}`}>{value?.replace('_', ' ')}</span>;
}
export function Severity({ value }) {
  return <span className={`severity sev-${value?.toLowerCase()}`}>{value}</span>;
}
export function PageTitle({ eyebrow, title, detail, action }) {
  return (
    <header className="page-title">
      <div>
        <div className="eyebrow">{eyebrow}</div>
        <h1>{title}</h1>
        {detail && <p>{detail}</p>}
      </div>
      {action}
    </header>
  );
}
export function IncidentRow({ item }) {
  return (
    <Link className="incident-row" to={`/incidents/${item._id}`}>
      <div className="row-id">{item.incidentNumber}</div>
      <div className="row-main">
        <strong>{item.title}</strong>
        <span>
          {item.service} · Updated {new Date(item.updatedAt).toLocaleDateString()}
        </span>
      </div>
      <Severity value={item.severity} />
      <Status value={item.status} />
      <span className="row-arrow">↗</span>
    </Link>
  );
}
