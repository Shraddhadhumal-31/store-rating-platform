import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../api/client.js';
import { FormField } from '../components/FormField.jsx';
import { ModalDialog } from '../components/ModalDialog.jsx';
import { PasswordInput } from '../components/PasswordInput.jsx';
import { SortableTable } from '../components/SortableTable.jsx';
import { RatingBadge } from '../components/StarRating.jsx';
import { ROLE_LABELS, ROLES } from '../context/AuthContext.jsx';
import {
  PASSWORD_PATTERN,
  validateAddress,
  validateEmail,
  validateName,
  validatePassword,
} from '../utils/validation.js';

export function AdminDashboardPage() {
  const [stats, setStats] = useState({ totalUsers: 0, totalStores: 0, totalRatings: 0 });
  const [activeTab, setActiveTab] = useState('stores');

  const [stores, setStores] = useState([]);
  const [users, setUsers] = useState([]);
  const [ownerOptions, setOwnerOptions] = useState([]);

  const [storeFilters, setStoreFilters] = useState({ name: '', email: '', address: '' });
  const [userFilters, setUserFilters] = useState({
    name: '',
    email: '',
    address: '',
    role: 'ALL',
  });

  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const [showAddUser, setShowAddUser] = useState(false);
  const [showAddStore, setShowAddStore] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [loadingUserDetails, setLoadingUserDetails] = useState(false);

  useEffect(() => {
    document.title = 'System Admin Dashboard | StorePulse';
  }, []);

  const loadStatsAndOwners = useCallback(async () => {
    const [statsData, ownersData] = await Promise.all([
      apiRequest('/admin/dashboard'),
      apiRequest(`/admin/users?role=${ROLES.STORE_OWNER}`),
    ]);
    setStats(statsData);
    setOwnerOptions(ownersData.users || []);
  }, []);

  const loadStores = useCallback(async (filters) => {
    const params = new URLSearchParams();
    if (filters.name.trim()) params.set('name', filters.name.trim());
    if (filters.email.trim()) params.set('email', filters.email.trim());
    if (filters.address.trim()) params.set('address', filters.address.trim());
    const qs = params.toString();
    const data = await apiRequest(`/admin/stores${qs ? `?${qs}` : ''}`);
    setStores(data.stores || []);
  }, []);

  const loadUsers = useCallback(async (filters) => {
    const params = new URLSearchParams();
    if (filters.name.trim()) params.set('name', filters.name.trim());
    if (filters.email.trim()) params.set('email', filters.email.trim());
    if (filters.address.trim()) params.set('address', filters.address.trim());
    if (filters.role && filters.role !== 'ALL') params.set('role', filters.role);
    const qs = params.toString();
    const data = await apiRequest(`/admin/users${qs ? `?${qs}` : ''}`);
    setUsers(data.users || []);
  }, []);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      await Promise.all([
        loadStatsAndOwners(),
        loadStores(storeFilters),
        loadUsers(userFilters),
      ]);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to load dashboard data.');
    } finally {
      setLoading(false);
    }
  }, [loadStatsAndOwners, loadStores, loadUsers, storeFilters, userFilters]);

  useEffect(() => {
    loadAll();
    // Initial fetch only; filter submissions trigger explicit refreshes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleStoreFilterSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    try {
      await loadStores(storeFilters);
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  const handleResetStoreFilters = async () => {
    const empty = { name: '', email: '', address: '' };
    setStoreFilters(empty);
    await loadStores(empty);
  };

  const handleUserFilterSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    try {
      await loadUsers(userFilters);
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  const handleResetUserFilters = async () => {
    const empty = { name: '', email: '', address: '', role: 'ALL' };
    setUserFilters(empty);
    await loadUsers(empty);
  };

  const openUserDetails = async (userId) => {
    setLoadingUserDetails(true);
    setSelectedUser({ id: userId });
    try {
      const data = await apiRequest(`/admin/users/${userId}`);
      setSelectedUser(data.user);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to fetch user details.');
      setSelectedUser(null);
    } finally {
      setLoadingUserDetails(false);
    }
  };

  const storeColumns = [
    {
      key: 'name',
      label: 'Name',
      sortable: true,
      type: 'string',
      cellClassName: 'cell-wrap',
    },
    {
      key: 'email',
      label: 'Email',
      sortable: true,
      type: 'string',
    },
    {
      key: 'address',
      label: 'Address',
      sortable: true,
      type: 'string',
      cellClassName: 'cell-wrap',
    },
    {
      key: 'rating',
      label: 'Rating',
      sortable: true,
      type: 'number',
      render: (row) => <RatingBadge rating={row.rating} count={row.ratingCount} />,
    },
  ];

  const userColumns = [
    {
      key: 'name',
      label: 'Name',
      sortable: true,
      type: 'string',
      cellClassName: 'cell-wrap',
    },
    {
      key: 'email',
      label: 'Email',
      sortable: true,
      type: 'string',
    },
    {
      key: 'address',
      label: 'Address',
      sortable: true,
      type: 'string',
      cellClassName: 'cell-wrap',
    },
    {
      key: 'role',
      label: 'Role',
      sortable: true,
      type: 'string',
      sortValue: (row) => ROLE_LABELS[row.role] || row.role,
      render: (row) => (
        <span className={`role-badge role-badge--${row.role}`}>
          {ROLE_LABELS[row.role] || row.role}
        </span>
      ),
    },
    {
      key: 'actions',
      label: 'Details',
      sortable: false,
      render: (row) => (
        <button
          type="button"
          className="btn btn--secondary btn--sm"
          aria-label={`View details for ${row.name}`}
          onClick={() => openUserDetails(row.id)}
        >
          View Details
        </button>
      ),
    },
  ];

  return (
    <main id="main-content" className="main-content">
      <div className="page-header">
        <div>
          <h1 className="page-title">System Administrator Dashboard</h1>
          <p className="page-subtitle">
            Manage platform stores, users, and monitor submitted ratings.
          </p>
        </div>

        <div className="header-actions">
          <button
            type="button"
            className="btn btn--secondary"
            onClick={() => setShowAddUser(true)}
          >
            + Add User
          </button>
          <button
            type="button"
            className="btn btn--primary"
            onClick={() => setShowAddStore(true)}
          >
            + Add Store
          </button>
        </div>
      </div>

      {errorMsg && (
        <div role="alert" className="alert alert--error">
          {errorMsg}
        </div>
      )}

      <section aria-label="Platform statistics" className="stats-grid">
        <div className="stat-card">
          <span className="stat-label">Total Users</span>
          <span className="stat-value">{stats.totalUsers}</span>
          <span className="stat-helper">Admins, Store Owners &amp; Normal Users</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Total Stores</span>
          <span className="stat-value">{stats.totalStores}</span>
          <span className="stat-helper">Registered stores on the platform</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Submitted Ratings</span>
          <span className="stat-value">{stats.totalRatings}</span>
          <span className="stat-helper">Verified user ratings (1–5 scale)</span>
        </div>
      </section>

      <div className="tab-bar" role="tablist" aria-label="Directory views">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'stores'}
          className="tab-btn"
          onClick={() => setActiveTab('stores')}
        >
          Stores ({stores.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'users'}
          className="tab-btn"
          onClick={() => setActiveTab('users')}
        >
          Users ({users.length})
        </button>
      </div>

      {loading ? (
        <div className="card">Loading platform directory...</div>
      ) : activeTab === 'stores' ? (
        <div role="tabpanel" aria-label="Stores management">
          <search className="filter-panel">
            <form className="filter-grid" onSubmit={handleStoreFilterSubmit}>
              <div className="field">
                <label className="field-label" htmlFor="filter-store-name">
                  Filter by Name
                </label>
                <input
                  id="filter-store-name"
                  type="search"
                  className="field-input"
                  value={storeFilters.name}
                  placeholder="Store name..."
                  onChange={(e) => setStoreFilters((p) => ({ ...p, name: e.target.value }))}
                />
              </div>

              <div className="field">
                <label className="field-label" htmlFor="filter-store-email">
                  Filter by Email
                </label>
                <input
                  id="filter-store-email"
                  type="search"
                  className="field-input"
                  value={storeFilters.email}
                  placeholder="Email..."
                  onChange={(e) => setStoreFilters((p) => ({ ...p, email: e.target.value }))}
                />
              </div>

              <div className="field">
                <label className="field-label" htmlFor="filter-store-address">
                  Filter by Address
                </label>
                <input
                  id="filter-store-address"
                  type="search"
                  className="field-input"
                  value={storeFilters.address}
                  placeholder="City, street..."
                  onChange={(e) => setStoreFilters((p) => ({ ...p, address: e.target.value }))}
                />
              </div>

              <div className="filter-actions">
                <button type="submit" className="btn btn--primary">
                  Apply Filters
                </button>
                <button
                  type="button"
                  className="btn btn--secondary"
                  onClick={handleResetStoreFilters}
                >
                  Reset
                </button>
              </div>
            </form>
          </search>

          <SortableTable
            title="Registered Stores"
            caption="List of all registered stores with email, address, and overall rating"
            columns={storeColumns}
            rows={stores}
            initialSortKey="name"
          />
        </div>
      ) : (
        <div role="tabpanel" aria-label="Users management">
          <search className="filter-panel">
            <form className="filter-grid" onSubmit={handleUserFilterSubmit}>
              <div className="field">
                <label className="field-label" htmlFor="filter-user-name">
                  Filter by Name
                </label>
                <input
                  id="filter-user-name"
                  type="search"
                  className="field-input"
                  value={userFilters.name}
                  placeholder="Full name..."
                  onChange={(e) => setUserFilters((p) => ({ ...p, name: e.target.value }))}
                />
              </div>

              <div className="field">
                <label className="field-label" htmlFor="filter-user-email">
                  Filter by Email
                </label>
                <input
                  id="filter-user-email"
                  type="search"
                  className="field-input"
                  value={userFilters.email}
                  placeholder="Email..."
                  onChange={(e) => setUserFilters((p) => ({ ...p, email: e.target.value }))}
                />
              </div>

              <div className="field">
                <label className="field-label" htmlFor="filter-user-address">
                  Filter by Address
                </label>
                <input
                  id="filter-user-address"
                  type="search"
                  className="field-input"
                  value={userFilters.address}
                  placeholder="Address..."
                  onChange={(e) => setUserFilters((p) => ({ ...p, address: e.target.value }))}
                />
              </div>

              <div className="field">
                <label className="field-label" htmlFor="filter-user-role">
                  Filter by Role
                </label>
                <select
                  id="filter-user-role"
                  className="field-select"
                  value={userFilters.role}
                  onChange={(e) => setUserFilters((p) => ({ ...p, role: e.target.value }))}
                >
                  <option value="ALL">All Roles</option>
                  <option value={ROLES.USER}>Normal User</option>
                  <option value={ROLES.ADMIN}>System Administrator</option>
                  <option value={ROLES.STORE_OWNER}>Store Owner</option>
                </select>
              </div>

              <div className="filter-actions">
                <button type="submit" className="btn btn--primary">
                  Apply Filters
                </button>
                <button
                  type="button"
                  className="btn btn--secondary"
                  onClick={handleResetUserFilters}
                >
                  Reset
                </button>
              </div>
            </form>
          </search>

          <SortableTable
            title="Platform Users"
            caption="List of users including name, email, address, role, and details view"
            columns={userColumns}
            rows={users}
            initialSortKey="name"
          />
        </div>
      )}

      <AddUserModal
        open={showAddUser}
        onClose={() => setShowAddUser(false)}
        onCreated={async () => {
          setShowAddUser(false);
          await Promise.all([loadStatsAndOwners(), loadUsers(userFilters)]);
          setActiveTab('users');
        }}
      />

      <AddStoreModal
        open={showAddStore}
        ownerOptions={ownerOptions}
        onClose={() => setShowAddStore(false)}
        onCreated={async () => {
          setShowAddStore(false);
          await Promise.all([
            loadStatsAndOwners(),
            loadStores(storeFilters),
            loadUsers(userFilters),
          ]);
          setActiveTab('stores');
        }}
      />

      <ModalDialog
        open={Boolean(selectedUser)}
        title="User Details"
        onClose={() => setSelectedUser(null)}
      >
        {loadingUserDetails ? (
          <p>Loading user details...</p>
        ) : (
          selectedUser && (
            <dl className="detail-list">
              <div className="detail-item">
                <dt>Name</dt>
                <dd>{selectedUser.name}</dd>
              </div>
              <div className="detail-item">
                <dt>Email</dt>
                <dd>{selectedUser.email}</dd>
              </div>
              <div className="detail-item">
                <dt>Address</dt>
                <dd>{selectedUser.address}</dd>
              </div>
              <div className="detail-item">
                <dt>Role</dt>
                <dd>
                  <span className={`role-badge role-badge--${selectedUser.role}`}>
                    {ROLE_LABELS[selectedUser.role] || selectedUser.role}
                  </span>
                </dd>
              </div>
              {selectedUser.role === ROLES.STORE_OWNER && (
                <>
                  <div className="detail-item">
                    <dt>Store Owner Rating</dt>
                    <dd>
                      <RatingBadge
                        rating={selectedUser.rating}
                        count={selectedUser.ratingCount}
                      />
                    </dd>
                  </div>
                  <div className="detail-item">
                    <dt>Owned Store(s)</dt>
                    <dd>
                      {selectedUser.stores?.length ? (
                        <ul style={{ margin: '0.25rem 0 0', paddingInlineStart: '1.25rem' }}>
                          {selectedUser.stores.map((s) => (
                            <li key={s.id}>
                              <strong>{s.name}</strong> —{' '}
                              {s.rating !== null ? `${s.rating} ★ (${s.ratingCount})` : 'No ratings yet'}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        'No store assigned yet.'
                      )}
                    </dd>
                  </div>
                </>
              )}
            </dl>
          )
        )}
        <div className="dialog-footer">
          <button
            type="button"
            className="btn btn--secondary"
            onClick={() => setSelectedUser(null)}
          >
            Close
          </button>
        </div>
      </ModalDialog>
    </main>
  );
}

function AddUserModal({ open, onClose, onCreated }) {
  const [form, setForm] = useState({
    name: '',
    email: '',
    address: '',
    password: '',
    role: ROLES.USER,
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const resetAndClose = () => {
    setForm({ name: '', email: '', address: '', password: '', role: ROLES.USER });
    setFieldErrors({});
    setServerError('');
    onClose();
  };

  const setField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (fieldErrors[key]) setFieldErrors((prev) => ({ ...prev, [key]: '' }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');

    const errors = {};
    const nameErr = validateName(form.name);
    if (nameErr) errors.name = nameErr;
    const emailErr = validateEmail(form.email);
    if (emailErr) errors.email = emailErr;
    const addrErr = validateAddress(form.address);
    if (addrErr) errors.address = addrErr;
    const pwdErr = validatePassword(form.password);
    if (pwdErr) errors.password = pwdErr;

    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    try {
      await apiRequest('/admin/users', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setForm({ name: '', email: '', address: '', password: '', role: ROLES.USER });
      setFieldErrors({});
      await onCreated();
    } catch (err) {
      setServerError(err.message || 'Unable to create user.');
      if (Array.isArray(err.errors)) {
        const mapped = {};
        for (const item of err.errors) mapped[item.field] = item.message;
        setFieldErrors(mapped);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalDialog open={open} title="Add New User" onClose={resetAndClose}>
      {serverError && (
        <div role="alert" className="alert alert--error">
          {serverError}
        </div>
      )}

      <form className="form-stack" onSubmit={handleSubmit} noValidate>
        <FormField
          label="Full Name"
          hint={`20–60 characters (${form.name.trim().length}/60).`}
          required
          error={fieldErrors.name}
          onBlurValidate={(val) => {
            const msg = validateName(val);
            setFieldErrors((p) => ({ ...p, name: msg }));
            return msg;
          }}
        >
          {({ id, classNameFallback, onBlurNotify, ...aria }) => (
            <input
              id={id}
              type="text"
              className={`field-input ${classNameFallback}`}
              value={form.name}
              minLength={20}
              maxLength={60}
              required
              autoFocus
              aria-describedby={aria['aria-describedby']}
              aria-invalid={aria['aria-invalid']}
              onChange={(e) => setField('name', e.target.value)}
              onBlur={(e) => onBlurNotify(e.target.value)}
            />
          )}
        </FormField>

        <FormField
          label="Email Address"
          required
          error={fieldErrors.email}
          onBlurValidate={(val) => {
            const msg = validateEmail(val);
            setFieldErrors((p) => ({ ...p, email: msg }));
            return msg;
          }}
        >
          {({ id, classNameFallback, onBlurNotify, ...aria }) => (
            <input
              id={id}
              type="email"
              className={`field-input ${classNameFallback}`}
              value={form.email}
              required
              aria-describedby={aria['aria-describedby']}
              aria-invalid={aria['aria-invalid']}
              onChange={(e) => setField('email', e.target.value)}
              onBlur={(e) => onBlurNotify(e.target.value)}
            />
          )}
        </FormField>

        <FormField
          label="Address"
          hint={`Max 400 characters (${form.address.trim().length}/400).`}
          required
          error={fieldErrors.address}
          onBlurValidate={(val) => {
            const msg = validateAddress(val);
            setFieldErrors((p) => ({ ...p, address: msg }));
            return msg;
          }}
        >
          {({ id, classNameFallback, onBlurNotify, ...aria }) => (
            <textarea
              id={id}
              className={`field-textarea ${classNameFallback}`}
              value={form.address}
              maxLength={400}
              required
              aria-describedby={aria['aria-describedby']}
              aria-invalid={aria['aria-invalid']}
              onChange={(e) => setField('address', e.target.value)}
              onBlur={(e) => onBlurNotify(e.target.value)}
            />
          )}
        </FormField>

        <FormField
          label="Role"
          required
          error={fieldErrors.role}
        >
          {({ id, ...aria }) => (
            <select
              id={id}
              className="field-select"
              value={form.role}
              aria-invalid={aria['aria-invalid']}
              onChange={(e) => setField('role', e.target.value)}
            >
              <option value={ROLES.USER}>Normal User</option>
              <option value={ROLES.ADMIN}>System Administrator</option>
              <option value={ROLES.STORE_OWNER}>Store Owner</option>
            </select>
          )}
        </FormField>

        <FormField
          label="Password"
          hint="8–16 characters, ≥1 uppercase letter and ≥1 special character."
          required
          error={fieldErrors.password}
          onBlurValidate={(val) => {
            const msg = validatePassword(val);
            setFieldErrors((p) => ({ ...p, password: msg }));
            return msg;
          }}
        >
          {({ id, onBlurNotify, ...aria }) => (
            <PasswordInput
              id={id}
              name="password"
              value={form.password}
              autoComplete="new-password"
              required
              minLength={8}
              maxLength={16}
              pattern={PASSWORD_PATTERN}
              ariaDescribedBy={aria['aria-describedby']}
              ariaInvalid={aria['aria-invalid']}
              onChange={(e) => setField('password', e.target.value)}
              onBlur={(e) => onBlurNotify(e.target.value)}
            />
          )}
        </FormField>

        <div className="dialog-footer">
          <button type="button" className="btn btn--secondary" onClick={resetAndClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn--primary" disabled={submitting}>
            {submitting ? 'Creating...' : 'Create User'}
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}

function AddStoreModal({ open, ownerOptions, onClose, onCreated }) {
  const [form, setForm] = useState({
    name: '',
    email: '',
    address: '',
    ownerId: '',
    createOwnerAccount: false,
    ownerPassword: '',
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const resetAndClose = () => {
    setForm({
      name: '',
      email: '',
      address: '',
      ownerId: '',
      createOwnerAccount: false,
      ownerPassword: '',
    });
    setFieldErrors({});
    setServerError('');
    onClose();
  };

  const setField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (fieldErrors[key]) setFieldErrors((prev) => ({ ...prev, [key]: '' }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');

    const errors = {};
    const nameErr = validateName(form.name, 'Store name');
    if (nameErr) errors.name = nameErr;
    const emailErr = validateEmail(form.email);
    if (emailErr) errors.email = emailErr;
    const addrErr = validateAddress(form.address);
    if (addrErr) errors.address = addrErr;
    if (form.createOwnerAccount) {
      const pwdErr = validatePassword(form.ownerPassword, 'Owner password');
      if (pwdErr) errors.ownerPassword = pwdErr;
    }

    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    try {
      await apiRequest('/admin/stores', {
        method: 'POST',
        body: JSON.stringify({
          name: form.name,
          email: form.email,
          address: form.address,
          ownerId: form.createOwnerAccount || !form.ownerId ? null : Number(form.ownerId),
          createOwnerAccount: form.createOwnerAccount,
          ownerPassword: form.createOwnerAccount ? form.ownerPassword : null,
        }),
      });
      setForm({
        name: '',
        email: '',
        address: '',
        ownerId: '',
        createOwnerAccount: false,
        ownerPassword: '',
      });
      setFieldErrors({});
      await onCreated();
    } catch (err) {
      setServerError(err.message || 'Unable to add store.');
      if (Array.isArray(err.errors)) {
        const mapped = {};
        for (const item of err.errors) mapped[item.field] = item.message;
        setFieldErrors(mapped);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalDialog open={open} title="Add New Store" onClose={resetAndClose}>
      {serverError && (
        <div role="alert" className="alert alert--error">
          {serverError}
        </div>
      )}

      <form className="form-stack" onSubmit={handleSubmit} noValidate>
        <FormField
          label="Store Name"
          hint={`20–60 characters (${form.name.trim().length}/60).`}
          required
          error={fieldErrors.name}
          onBlurValidate={(val) => {
            const msg = validateName(val, 'Store name');
            setFieldErrors((p) => ({ ...p, name: msg }));
            return msg;
          }}
        >
          {({ id, classNameFallback, onBlurNotify, ...aria }) => (
            <input
              id={id}
              type="text"
              className={`field-input ${classNameFallback}`}
              value={form.name}
              minLength={20}
              maxLength={60}
              required
              autoFocus
              aria-describedby={aria['aria-describedby']}
              aria-invalid={aria['aria-invalid']}
              onChange={(e) => setField('name', e.target.value)}
              onBlur={(e) => onBlurNotify(e.target.value)}
            />
          )}
        </FormField>

        <FormField
          label="Store Email"
          required
          error={fieldErrors.email}
          onBlurValidate={(val) => {
            const msg = validateEmail(val);
            setFieldErrors((p) => ({ ...p, email: msg }));
            return msg;
          }}
        >
          {({ id, classNameFallback, onBlurNotify, ...aria }) => (
            <input
              id={id}
              type="email"
              className={`field-input ${classNameFallback}`}
              value={form.email}
              required
              aria-describedby={aria['aria-describedby']}
              aria-invalid={aria['aria-invalid']}
              onChange={(e) => setField('email', e.target.value)}
              onBlur={(e) => onBlurNotify(e.target.value)}
            />
          )}
        </FormField>

        <FormField
          label="Store Address"
          hint={`Max 400 characters (${form.address.trim().length}/400).`}
          required
          error={fieldErrors.address}
          onBlurValidate={(val) => {
            const msg = validateAddress(val);
            setFieldErrors((p) => ({ ...p, address: msg }));
            return msg;
          }}
        >
          {({ id, classNameFallback, onBlurNotify, ...aria }) => (
            <textarea
              id={id}
              className={`field-textarea ${classNameFallback}`}
              value={form.address}
              maxLength={400}
              required
              aria-describedby={aria['aria-describedby']}
              aria-invalid={aria['aria-invalid']}
              onChange={(e) => setField('address', e.target.value)}
              onBlur={(e) => onBlurNotify(e.target.value)}
            />
          )}
        </FormField>

        <div className="checkbox-row">
          <input
            id="create-owner-checkbox"
            type="checkbox"
            checked={form.createOwnerAccount}
            onChange={(e) => setField('createOwnerAccount', e.target.checked)}
          />
          <label htmlFor="create-owner-checkbox" className="field-label">
            Also create a Store Owner login account with this store&apos;s details
          </label>
        </div>

        {form.createOwnerAccount ? (
          <FormField
            label="Store Owner Password"
            hint="8–16 characters, ≥1 uppercase letter and ≥1 special character."
            required
            error={fieldErrors.ownerPassword}
            onBlurValidate={(val) => {
              const msg = validatePassword(val, 'Owner password');
              setFieldErrors((p) => ({ ...p, ownerPassword: msg }));
              return msg;
            }}
          >
            {({ id, onBlurNotify, ...aria }) => (
              <PasswordInput
                id={id}
                name="ownerPassword"
                value={form.ownerPassword}
                autoComplete="new-password"
                required
                minLength={8}
                maxLength={16}
                pattern={PASSWORD_PATTERN}
                ariaDescribedBy={aria['aria-describedby']}
                ariaInvalid={aria['aria-invalid']}
                onChange={(e) => setField('ownerPassword', e.target.value)}
                onBlur={(e) => onBlurNotify(e.target.value)}
              />
            )}
          </FormField>
        ) : (
          <FormField label="Assign Existing Store Owner (Optional)">
            {({ id }) => (
              <select
                id={id}
                className="field-select"
                value={form.ownerId}
                onChange={(e) => setField('ownerId', e.target.value)}
              >
                <option value="">Unassigned</option>
                {ownerOptions.map((owner) => (
                  <option key={owner.id} value={owner.id}>
                    {owner.name} ({owner.email})
                  </option>
                ))}
              </select>
            )}
          </FormField>
        )}

        <div className="dialog-footer">
          <button type="button" className="btn btn--secondary" onClick={resetAndClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn--primary" disabled={submitting}>
            {submitting ? 'Creating...' : 'Create Store'}
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}
