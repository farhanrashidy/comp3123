import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { Link, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import api, { errorMessage } from './api';

const AuthContext = createContext(null);
const useAuth = () => useContext(AuthContext);

function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('token'));
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem('user') || 'null'));
  const navigate = useNavigate();

  useEffect(() => {
    function expire() {
      setToken(null);
      setUser(null);
      navigate('/login', {
        replace: true,
        state: { expired: true },
      });
    }

    window.addEventListener('session-expired', expire);
    return () => window.removeEventListener('session-expired', expire);
  }, [navigate]);

  const value = useMemo(() => ({
    token,
    user,
    signIn(data) {
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      setToken(data.token);
      setUser(data.user);
    },
    signOut() {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      setToken(null);
      setUser(null);
      navigate('/login', { replace: true });
    },
  }), [token, user, navigate]);

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

function Guard({ children }) {
  return useAuth().token ? children : <Navigate to="/login" replace />;
}

function Brand({ compact = false }) {
  const { token } = useAuth();

  return (
    <Link
      className={`brand ${compact ? 'brand-compact' : ''}`}
      to={token ? '/' : '/login'}
    >
      <span className="brand-mark">C2</span>
      <span>COMP3123 Assignment 2</span>
    </Link>
  );
}

function AuthLayout({ children }) {
  return (
    <main className="auth-page">
      <section className="auth-content">
        <div className="mobile-brand"><Brand compact /></div>
        {children}
        <footer>Secure employee management <span>·</span> COMP3123</footer>
      </section>
    </main>
  );
}

function AuthForm({ mode }) {
  const signup = mode === 'signup';
  const [values, setValues] = useState({
    username: '',
    email: '',
    identifier: '',
    password: '',
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState('');
  const location = useLocation();
  const navigate = useNavigate();
  const auth = useAuth();
  const expired = location.state?.expired;

  function change(event) {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
    setError('');
  }

  async function submit(event) {
    event.preventDefault();
    setError('');
    setDone('');

    if (signup && values.password.length < 8) {
      setError('Use at least 8 characters for your password.');
      return;
    }

    setBusy(true);
    try {
      if (signup) {
        await api.post('/user/signup', values);
        setDone('Your account is ready. Sign in to continue.');
        setTimeout(() => navigate('/login', { replace: true }), 650);
      } else {
        const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.identifier);
        const payload = {
          [isEmail ? 'email' : 'username']: values.identifier,
          password: values.password,
        };
        const { data } = await api.post('/user/login', payload);
        auth.signIn(data);
        navigate('/', { replace: true });
      }
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout>
      <div className="auth-card">
        <div className="auth-heading">
          <span className="eyebrow">
            {signup ? 'CREATE YOUR ACCOUNT' : 'COMP 3123 ASSIGNMENT 2'}
          </span>
          <h2>{signup ? 'Start your workspace' : 'Sign in'}</h2>
          
        </div>

        {expired && (
          <div className="notice">
            Your session has expired. Please sign in again.
          </div>
        )}
        {error && <div className="alert" role="alert">{error}</div>}
        {done && <div className="success" role="status">{done}</div>}

        <form className="stack-form" onSubmit={submit}>
          {signup && (
            <label>
              Username
              <span className="input-wrap">
                <span className="input-icon">@</span>
                <input
                  name="username"
                  autoComplete="username"
                  required
                  minLength="3"
                  maxLength="30"
                  value={values.username}
                  onChange={change}
                  placeholder="Choose a username"
                />
              </span>
            </label>
          )}

          <label>
            {signup ? 'Email address' : 'Email or username'}
            <span className="input-wrap">    
              <input
                name={signup ? 'email' : 'identifier'}
                type={signup ? 'email' : 'text'}
                autoComplete="username"
                required
                value={signup ? values.email : values.identifier}
                onChange={change}
                placeholder={signup ? 'you@company.com' : 'you@company.com or username'}
              />
            </span>
          </label>

          <label>
            Password
            <span className="input-wrap">
              <input
                name="password"
                type="password"
                autoComplete={signup ? 'new-password' : 'current-password'}
                required
                minLength={signup ? 8 : 1}
                value={values.password}
                onChange={change}
                placeholder={signup ? 'At least 8 characters' : 'Enter your password'}
              />
            </span>
          </label>

          <button className="button button-primary button-wide" disabled={busy}>
            {busy ? (
              <>
                <span className="spinner" />
                {signup ? ' Creating account…' : ' Signing in…'}
              </>
            ) : (
              <>
                {signup ? 'Create account' : 'Sign in'} <span>→</span>
              </>
            )}
          </button>
        </form>

        <p className="switch-auth">
          {signup ? 'Already have an account?' : 'New to COMP3123 Assignment 2?'}{' '}
          <Link to={signup ? '/login' : '/signup'}>
            {signup ? 'Sign in' : 'Create an account'}
          </Link>
        </p>
        {signup && (
          <p className="password-hint">
            Use 8+ characters with a lowercase letter, uppercase letter, and number.
          </p>
        )}
      </div>
    </AuthLayout>
  );
}

function Shell({ children }) {
  const { user, signOut } = useAuth();
  const location = useLocation();

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <Brand compact />
          <div className="nav-links">
            <Link
              className={location.pathname === '/' ? 'nav-active' : ''}
              to="/"
            >
              Directory
            </Link>
            <span className="nav-divider" />
            <div className="user-menu">
              <span className="user-avatar">
                {(user?.username || 'U').slice(0, 2).toUpperCase()}
              </span>
              <div className="user-copy">
                <b>{user?.username || 'Workspace user'}</b>
                <small>Workspace member</small>
              </div>
              <button
                className="signout"
                onClick={signOut}
                title="Sign out"
                aria-label="Sign out"
              >
                ↗
              </button>
            </div>
          </div>
        </div>
      </header>
      {children}
      <footer className="app-footer">
        <span>© 2026 COMP3123 Assignment 2</span>
        <span>Employee information stays private to your account.</span>
      </footer>
    </div>
  );
}

function pictureUrl(path) {
  return path ? `${import.meta.env.VITE_API_ORIGIN || ''}${path}` : '';
}

function Avatar({ employee, large = false }) {
  const initials = `${employee.first_name?.[0] || ''}${employee.last_name?.[0] || ''}`
    .toUpperCase();
  const className = `employee-avatar ${large ? 'avatar-large' : ''}`;

  return employee.profile_picture ? (
    <img
      className={className}
      src={pictureUrl(employee.profile_picture)}
      alt={`${employee.first_name} ${employee.last_name}`}
    />
  ) : (
    <span className={`${className} avatar-fallback`}>
      {initials || '·'}
    </span>
  );
}

function EmployeeForm({ initial = {}, onSave, onClose, title }) {
  const [values, setValues] = useState({
    first_name: '',
    last_name: '',
    email: '',
    position: '',
    department: '',
    salary: '',
    date_of_joining: '',
    ...initial,
  });
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(
    initial.profile_picture ? pictureUrl(initial.profile_picture) : '',
  );
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  function change(event) {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
  }

  function choose(event) {
    const selected = event.target.files?.[0];
    if (!selected) return;

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(selected.type)) {
      setError('Choose a JPEG, PNG, or WebP image.');
      event.target.value = '';
      return;
    }
    if (selected.size > 2 * 1024 * 1024) {
      setError('The image must be 2 MB or smaller.');
      event.target.value = '';
      return;
    }

    setError('');
    setFile(selected);
    setPreview(URL.createObjectURL(selected));
  }

  async function submit(event) {
    event.preventDefault();
    setError('');
    setBusy(true);

    const form = new FormData();
    Object.entries(values).forEach(([key, value]) => form.append(key, value));
    if (file) form.append('profile_picture', file);

    try {
      await onSave(form);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="form-title"
      >
        <div className="modal-head">
          <div>
            <span className="eyebrow">TEAM DIRECTORY</span>
            <h2 id="form-title">{title}</h2>
          </div>
          <button
            className="icon-button"
            onClick={onClose}
            aria-label="Close"
          >
            ×
          </button>
        </div>

        {error && <div className="alert">{error}</div>}

        <form className="employee-form" onSubmit={submit}>
          <label className="photo-upload">
            <span className="photo-preview">
              {preview ? <img src={preview} alt="Profile preview" /> : <span>+</span>}
            </span>
            <span>
              <b>Profile photo</b>
              <small>JPEG, PNG or WebP · up to 2 MB</small>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={choose}
              />
            </span>
          </label>

          <div className="form-grid">
            <label>
              First name
              <input required maxLength="60" name="first_name" value={values.first_name} onChange={change} placeholder="First name" />
            </label>
            <label>
              Last name
              <input required maxLength="60" name="last_name" value={values.last_name} onChange={change} placeholder="Last name" />
            </label>
            <label>
              Email
              <input required type="email" name="email" value={values.email} onChange={change} placeholder="name@company.com" />
            </label>
            <label>
              Department
              <input required maxLength="100" name="department" value={values.department} onChange={change} placeholder="e.g. Engineering" />
            </label>
            <label>
              Position
              <input required maxLength="100" name="position" value={values.position} onChange={change} placeholder="e.g. Product designer" />
            </label>
            <label>
              Annual salary
              <input required type="number" min="0" step="0.01" name="salary" value={values.salary} onChange={change} placeholder="0.00" />
            </label>
            <label className="full-field">
              Date of joining
              <input
                required
                type="date"
                name="date_of_joining"
                value={values.date_of_joining ? String(values.date_of_joining).slice(0, 10) : ''}
                onChange={change}
              />
            </label>
          </div>

          <div className="modal-actions">
            <button type="button" className="button button-quiet" onClick={onClose}>
              Cancel
            </button>
            <button className="button button-primary" disabled={busy}>
              {busy ? 'Saving…' : 'Save employee'} <span>→</span>
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

function EmployeeDetails({ employee, onClose, onEdit }) {
  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className="modal detail-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="detail-title"
      >
        <div className="modal-head">
          <div>
            <span className="eyebrow">EMPLOYEE PROFILE</span>
            <h2 id="detail-title">Team member</h2>
          </div>
          <button className="icon-button" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>

        <div className="profile-summary">
          <Avatar employee={employee} large />
          <div>
            <h3>{employee.first_name} {employee.last_name}</h3>
            <p>{employee.position}</p>
            <span className="dept-pill">{employee.department}</span>
          </div>
        </div>

        <div className="detail-grid">
          <div>
            <small>EMAIL ADDRESS</small>
            <a href={`mailto:${employee.email}`}>{employee.email}</a>
          </div>
          <div><small>DEPARTMENT</small><b>{employee.department}</b></div>
          <div><small>POSITION</small><b>{employee.position}</b></div>
          <div>
            <small>ANNUAL SALARY</small>
            <b>
              {Number(employee.salary).toLocaleString(undefined, {
                style: 'currency',
                currency: 'CAD',
                maximumFractionDigits: 0,
              })}
            </b>
          </div>
          <div>
            <small>DATE OF JOINING</small>
            <b>
              {new Date(employee.date_of_joining).toLocaleDateString(undefined, {
                year: 'numeric',
                month: 'long',
                day: 'numeric',
                timeZone: 'UTC',
              })}
            </b>
          </div>
        </div>

        <div className="modal-actions">
          <button className="button button-quiet" onClick={onClose}>Close</button>
          <button className="button button-primary" onClick={() => onEdit(employee)}>
            Edit employee <span>→</span>
          </button>
        </div>
      </section>
    </div>
  );
}

function Directory() {
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [department, setDepartment] = useState('');
  const [position, setPosition] = useState('');
  const [searchActive, setSearchActive] = useState(false);
  const [form, setForm] = useState(null);
  const [selected, setSelected] = useState(null);
  const [toast, setToast] = useState('');

  function activeFilters() {
    return searchActive
      ? {
          ...(department && { department }),
          ...(position && { position }),
        }
      : null;
  }

  async function load(filters = null) {
    setLoading(true);
    setError('');

    try {
      const { data } = filters
        ? await api.get('/emp/employees/search', { params: filters })
        : await api.get('/emp/employees');
      setEmployees(data.employees || []);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function search(event) {
    event?.preventDefault();
    const filters = {
      ...(department.trim() && { department: department.trim() }),
      ...(position.trim() && { position: position.trim() }),
    };
    if (!Object.keys(filters).length) return;

    setSearchActive(true);
    await load(filters);
  }

  async function clearSearch() {
    setDepartment('');
    setPosition('');
    setSearchActive(false);
    await load();
  }

  async function save(formData) {
    if (form?.id) {
      await api.put(`/emp/employees/${form.id}`, formData);
    } else {
      await api.post('/emp/employees', formData);
    }

    setForm(null);
    setToast(form?.id
      ? 'Employee details updated.'
      : 'Employee added to your directory.');
    setTimeout(() => setToast(''), 3200);
    await load(activeFilters());
  }

  async function remove(employee) {
    const name = `${employee.first_name} ${employee.last_name}`;
    if (!window.confirm(`Remove ${name} from your directory?`)) return;

    try {
      await api.delete('/emp/employees', { params: { eid: employee._id } });
      setToast('Employee removed.');
      setTimeout(() => setToast(''), 3200);
      await load(activeFilters());
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  function edit(employee) {
    setSelected(null);
    setForm({ ...employee, id: employee._id });
  }

  const count = employees.length;

  return (
    <Shell>
      <main className="page-wrap">
        <section className="page-heading">
          <div>
            <span className="eyebrow">PEOPLE DIRECTORY</span>
            <h1>Your team, at a glance.</h1>
            <p>Keep your employee information organized in one secure workspace.</p>
          </div>
          <button className="button button-primary add-button" onClick={() => setForm({})}>
            <span className="plus">+</span> Add employee
          </button>
        </section>

        <section className="stat-strip">
          <div className="stat-icon">♧</div>
          <div>
            <span className="stat-value">{loading ? '—' : count}</span>
            <span className="stat-label">
              {searchActive ? 'matching employees' : 'team members'}
            </span>
          </div>
          <div className="stat-note">
            <span className="status-dot" /> PRIVATE TO YOUR WORKSPACE
          </div>
        </section>

        <section className="directory-panel">
          <div className="panel-title">
            <div>
              <h2>Employee directory</h2>
              <p>Browse and manage your team members.</p>
            </div>
            <span className="count-badge">
              {loading ? '…' : count} {count === 1 ? 'person' : 'people'}
            </span>
          </div>

          <form className="search-bar" onSubmit={search}>
            <label className="search-field">
              <span>⌕</span>
              <input
                value={department}
                onChange={(event) => setDepartment(event.target.value)}
                placeholder="Search department"
                aria-label="Search by department"
              />
            </label>
            <label className="search-field">
              <span>⌕</span>
              <input
                value={position}
                onChange={(event) => setPosition(event.target.value)}
                placeholder="Search position"
                aria-label="Search by position"
              />
            </label>
            <button
              className="button button-search"
              disabled={!department.trim() && !position.trim()}
            >
              Search
            </button>
            {searchActive && (
              <button type="button" className="clear-search" onClick={clearSearch}>
                Clear
              </button>
            )}
          </form>

          {error && (
            <div className="alert panel-alert">
              {error}
              <button className="retry" onClick={() => load()}>
                Try again
              </button>
            </div>
          )}

          {loading ? (
            <div className="loading-state">
              <span className="spinner spinner-dark" />
              <span>Loading your directory…</span>
            </div>
          ) : count === 0 ? (
            <div className="empty-state">
              <div className="empty-illustration"><span>♧</span></div>
              <h3>
                {searchActive ? 'No matching employees' : 'Your directory is ready'}
              </h3>
              <p>
                {searchActive
                  ? 'Try a different department or position, or clear your search.'
                  : 'Add your first team member to start building your employee directory.'}
              </p>
              {searchActive ? (
                <button className="button button-quiet" onClick={clearSearch}>
                  Clear search
                </button>
              ) : (
                <button className="button button-primary" onClick={() => setForm({})}>
                  Add your first employee <span>→</span>
                </button>
              )}
            </div>
          ) : (
            <div className="employee-list">
              <div className="list-header">
                <span>TEAM MEMBER</span>
                <span>DEPARTMENT</span>
                <span>POSITION</span>
                <span>EMAIL</span>
                <span>JOINED</span>
                <span />
              </div>
              {employees.map((employee) => (
                <article className="employee-row" key={employee._id}>
                  <button className="person-cell" onClick={() => setSelected(employee)}>
                    <Avatar employee={employee} />
                    <span>
                      <b>{employee.first_name} {employee.last_name}</b>
                      <small>{employee.department}</small>
                    </span>
                  </button>
                  <span className="dept-cell">
                    <span className="dept-pill">{employee.department}</span>
                  </span>
                  <span className="position-cell">{employee.position}</span>
                  <a className="email-cell" href={`mailto:${employee.email}`}>
                    {employee.email}
                  </a>
                  <span className="joined-cell">
                    {new Date(employee.date_of_joining).toLocaleDateString(undefined, {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                      timeZone: 'UTC',
                    })}
                  </span>
                  <div className="row-actions">
                    <button
                      title="View"
                      aria-label={`View ${employee.first_name}`}
                      onClick={() => setSelected(employee)}
                    >
                      ↗
                    </button>
                    <button
                      title="Edit"
                      aria-label={`Edit ${employee.first_name}`}
                      onClick={() => edit(employee)}
                    >
                      ✎
                    </button>
                    <button
                      className="delete-action"
                      title="Delete"
                      aria-label={`Delete ${employee.first_name}`}
                      onClick={() => remove(employee)}
                    >
                      ⌫
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <div className="directory-footnote">
          <span className="lock-icon">⌑</span>
          {' '}Your employee data is protected and visible only to you.
        </div>
      </main>

      {toast && (
        <div className="toast" role="status">
          <span>✓</span>{toast}
        </div>
      )}
      {form && (
        <EmployeeForm
          key={form.id || 'new'}
          initial={form}
          title={form.id ? 'Update employee' : 'Add an employee'}
          onSave={save}
          onClose={() => setForm(null)}
        />
      )}
      {selected && (
        <EmployeeDetails
          employee={selected}
          onClose={() => setSelected(null)}
          onEdit={edit}
        />
      )}
    </Shell>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<AuthForm mode="login" />} />
        <Route path="/signup" element={<AuthForm mode="signup" />} />
        <Route
          path="/"
          element={
            <Guard>
              <Directory />
            </Guard>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AuthProvider>
  );
}
