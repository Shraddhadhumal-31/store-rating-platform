import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../api/client.js';
import { ModalDialog } from '../components/ModalDialog.jsx';
import { SortableTable } from '../components/SortableTable.jsx';
import { RatingBadge, StarPicker } from '../components/StarRating.jsx';

export function UserStoresPage() {
  const [stores, setStores] = useState([]);
  const [nameQuery, setNameQuery] = useState('');
  const [addressQuery, setAddressQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [feedbackMsg, setFeedbackMsg] = useState('');

  const [ratingTarget, setRatingTarget] = useState(null);
  const [selectedStars, setSelectedStars] = useState(5);
  const [submittingRating, setSubmittingRating] = useState(false);

  useEffect(() => {
    document.title = 'Registered Stores | StorePulse';
  }, []);

  const fetchStores = useCallback(async (name, address) => {
    setLoading(true);
    setErrorMsg('');
    try {
      const params = new URLSearchParams();
      if (name.trim()) params.set('name', name.trim());
      if (address.trim()) params.set('address', address.trim());
      const qs = params.toString();
      const data = await apiRequest(`/stores${qs ? `?${qs}` : ''}`);
      setStores(data.stores || []);
    } catch (err) {
      setErrorMsg(err.message || 'Unable to load stores.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStores('', '');
  }, [fetchStores]);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchStores(nameQuery, addressQuery);
  };

  const handleReset = () => {
    setNameQuery('');
    setAddressQuery('');
    fetchStores('', '');
  };

  const openRatingModal = (store) => {
    setRatingTarget(store);
    setSelectedStars(store.userRating || 5);
    setFeedbackMsg('');
    setErrorMsg('');
  };

  const handleRatingSubmit = async (e) => {
    e.preventDefault();
    if (!ratingTarget) return;

    setSubmittingRating(true);
    setErrorMsg('');
    try {
      const isModifying = ratingTarget.userRating !== null;
      const method = isModifying ? 'PUT' : 'POST';
      const result = await apiRequest(`/stores/${ratingTarget.id}/rating`, {
        method,
        body: JSON.stringify({ rating: selectedStars }),
      });

      setStores((prev) =>
        prev.map((s) =>
          s.id === ratingTarget.id
            ? {
                ...s,
                userRating: result.userRating,
                overallRating: result.overallRating,
                ratingCount: result.ratingCount,
              }
            : s
        )
      );
      setFeedbackMsg(
        `Your ${selectedStars}-star rating for "${ratingTarget.name}" has been ${
          isModifying ? 'updated' : 'submitted'
        }.`
      );
      setRatingTarget(null);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to save rating.');
    } finally {
      setSubmittingRating(false);
    }
  };

  const columns = [
    {
      key: 'name',
      label: 'Store Name',
      sortable: true,
      type: 'string',
      cellClassName: 'cell-wrap',
    },
    {
      key: 'address',
      label: 'Address',
      sortable: true,
      type: 'string',
      cellClassName: 'cell-wrap',
    },
    {
      key: 'overallRating',
      label: 'Overall Rating',
      sortable: true,
      type: 'number',
      render: (row) => (
        <RatingBadge rating={row.overallRating} count={row.ratingCount} />
      ),
    },
    {
      key: 'userRating',
      label: 'Your Rating',
      sortable: true,
      type: 'number',
      render: (row) =>
        row.userRating !== null ? (
          <RatingBadge rating={row.userRating} />
        ) : (
          <span className="rating-pill rating-pill--empty">Not rated</span>
        ),
    },
    {
      key: 'action',
      label: 'Action',
      sortable: false,
      render: (row) => {
        const hasRated = row.userRating !== null;
        return (
          <button
            type="button"
            className={`btn btn--sm ${hasRated ? 'btn--secondary' : 'btn--primary'}`}
            onClick={() => openRatingModal(row)}
          >
            {hasRated ? 'Modify Rating' : 'Submit Rating'}
          </button>
        );
      },
    },
  ];

  return (
    <main id="main-content" className="main-content">
      <div className="page-header">
        <div>
          <h1 className="page-title">Registered Stores</h1>
          <p className="page-subtitle">
            Search stores by name or address, view overall ratings, and submit or update your rating.
          </p>
        </div>
      </div>

      {errorMsg && (
        <div role="alert" className="alert alert--error">
          {errorMsg}
        </div>
      )}
      {feedbackMsg && (
        <div role="status" className="alert alert--success">
          {feedbackMsg}
        </div>
      )}

      <search className="filter-panel">
        <form className="filter-grid" onSubmit={handleSearch}>
          <div className="field">
            <label className="field-label" htmlFor="search-store-name">
              Search by Store Name
            </label>
            <input
              id="search-store-name"
              type="search"
              className="field-input"
              value={nameQuery}
              placeholder="e.g. Greenfield Organic..."
              onChange={(e) => setNameQuery(e.target.value)}
            />
          </div>

          <div className="field">
            <label className="field-label" htmlFor="search-store-address">
              Search by Address
            </label>
            <input
              id="search-store-address"
              type="search"
              className="field-input"
              value={addressQuery}
              placeholder="e.g. Brooklyn, Austin..."
              onChange={(e) => setAddressQuery(e.target.value)}
            />
          </div>

          <div className="filter-actions">
            <button type="submit" className="btn btn--primary">
              Search
            </button>
            <button type="button" className="btn btn--secondary" onClick={handleReset}>
              Clear
            </button>
          </div>
        </form>
      </search>

      {loading ? (
        <div className="card">Loading registered stores...</div>
      ) : (
        <SortableTable
          title="All Registered Stores"
          caption="Directory of registered stores with address, overall rating, your submitted rating, and rating actions"
          columns={columns}
          rows={stores}
          initialSortKey="name"
        />
      )}

      <ModalDialog
        open={Boolean(ratingTarget)}
        title={ratingTarget?.userRating ? 'Modify Your Rating' : 'Submit Rating'}
        onClose={() => setRatingTarget(null)}
      >
        {ratingTarget && (
          <form className="form-stack" onSubmit={handleRatingSubmit}>
            <div>
              <strong>{ratingTarget.name}</strong>
              <p className="page-subtitle">{ratingTarget.address}</p>
            </div>

            <div className="field">
              <span className="field-label">Choose a rating (1 to 5 stars)</span>
              <StarPicker
                value={selectedStars}
                onChange={setSelectedStars}
                label={`Rate ${ratingTarget.name}`}
              />
              <span className="field-hint">
                Selected: <strong>{selectedStars} / 5</strong>
              </span>
            </div>

            <div className="dialog-footer">
              <button
                type="button"
                className="btn btn--secondary"
                onClick={() => setRatingTarget(null)}
              >
                Cancel
              </button>
              <button type="submit" className="btn btn--primary" disabled={submittingRating}>
                {submittingRating
                  ? 'Saving...'
                  : ratingTarget.userRating
                    ? 'Update Rating'
                    : 'Submit Rating'}
              </button>
            </div>
          </form>
        )}
      </ModalDialog>
    </main>
  );
}
