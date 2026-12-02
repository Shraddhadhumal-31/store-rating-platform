import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../api/client.js';
import { SortableTable } from '../components/SortableTable.jsx';
import { RatingBadge } from '../components/StarRating.jsx';

export function OwnerDashboardPage() {
  const [data, setData] = useState({
    stores: [],
    averageRating: null,
    totalRatings: 0,
    ratings: [],
  });
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    document.title = 'Store Owner Dashboard | StorePulse';
  }, []);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await apiRequest('/owner/dashboard');
      setData(res);
    } catch (err) {
      setErrorMsg(err.message || 'Unable to load store owner dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const ratingColumns = [
    {
      key: 'userName',
      label: 'User Name',
      sortable: true,
      type: 'string',
      cellClassName: 'cell-wrap',
    },
    {
      key: 'userEmail',
      label: 'Email',
      sortable: true,
      type: 'string',
    },
    {
      key: 'userAddress',
      label: 'Address',
      sortable: true,
      type: 'string',
      cellClassName: 'cell-wrap',
    },
    ...(data.stores.length > 1
      ? [
          {
            key: 'storeName',
            label: 'Store',
            sortable: true,
            type: 'string',
          },
        ]
      : []),
    {
      key: 'rating',
      label: 'Submitted Rating',
      sortable: true,
      type: 'number',
      render: (row) => <RatingBadge rating={row.rating} />,
    },
    {
      key: 'updatedAt',
      label: 'Date',
      sortable: true,
      type: 'date',
      render: (row) =>
        new Date(row.updatedAt).toLocaleDateString(undefined, {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
        }),
    },
  ];

  const primaryStore = data.stores[0];

  return (
    <main id="main-content" className="main-content">
      <div className="page-header">
        <div>
          <h1 className="page-title">Store Owner Dashboard</h1>
          <p className="page-subtitle">
            {primaryStore
              ? `Performance and customer ratings for ${primaryStore.name}`
              : 'Monitor your store ratings and customer feedback.'}
          </p>
        </div>
      </div>

      {errorMsg && (
        <div role="alert" className="alert alert--error">
          {errorMsg}
        </div>
      )}

      {loading ? (
        <div className="card">Loading your store dashboard...</div>
      ) : (
        <>
          <section aria-label="Store rating summary" className="stats-grid">
            <div className="stat-card">
              <span className="stat-label">Average Store Rating</span>
              <span className="stat-value">
                {data.averageRating !== null ? `${data.averageRating} ★` : '—'}
              </span>
              <span className="stat-helper">
                {data.averageRating !== null
                  ? 'Out of 5.00 stars'
                  : 'No ratings submitted yet'}
              </span>
            </div>

            <div className="stat-card">
              <span className="stat-label">Total Ratings Received</span>
              <span className="stat-value">{data.totalRatings}</span>
              <span className="stat-helper">Users who rated your store</span>
            </div>

            {primaryStore && (
              <div className="stat-card">
                <span className="stat-label">Store Details</span>
                <span style={{ fontWeight: 700, fontSize: '1.05rem' }}>
                  {primaryStore.name}
                </span>
                <span className="stat-helper">{primaryStore.address}</span>
              </div>
            )}
          </section>

          {data.stores.length === 0 ? (
            <div className="card">
              <p>
                No store is currently assigned to your account. Ask a System Administrator to
                link your Store Owner account to a store.
              </p>
            </div>
          ) : (
            <SortableTable
              title="Users Who Rated Your Store"
              caption="List of users who submitted ratings for your store"
              columns={ratingColumns}
              rows={data.ratings}
              initialSortKey="updatedAt"
              initialSortDirection="descending"
              emptyMessage="No users have submitted ratings for your store yet."
            />
          )}
        </>
      )}
    </main>
  );
}
