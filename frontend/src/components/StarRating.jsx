export function RatingBadge({ rating, count, emptyText = 'No ratings yet' }) {
  if (rating === null || rating === undefined) {
    return <span className="rating-pill rating-pill--empty">{emptyText}</span>;
  }

  const formatted = Number.isInteger(Number(rating))
    ? Number(rating).toFixed(1)
    : Number(rating).toFixed(2);

  return (
    <span className="rating-pill">
      <span aria-hidden="true">★</span>
      <span>{formatted}</span>
      {typeof count === 'number' && (
        <span style={{ fontWeight: 500, opacity: 0.85 }}>
          ({count})
        </span>
      )}
    </span>
  );
}

export function StarPicker({ value, onChange, label = 'Select rating' }) {
  return (
    <div role="radiogroup" aria-label={label} className="star-picker">
      {[1, 2, 3, 4, 5].map((star) => {
        const selected = Number(value) >= star;
        const checked = Number(value) === star;
        return (
          <button
            key={star}
            type="button"
            role="radio"
            aria-checked={checked}
            aria-label={`${star} ${star === 1 ? 'star' : 'stars'}`}
            className={`star-btn ${selected ? 'is-active' : ''}`}
            onClick={() => onChange(star)}
          >
            <span aria-hidden="true">★</span>
          </button>
        );
      })}
    </div>
  );
}
