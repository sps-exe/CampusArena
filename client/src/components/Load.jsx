/** Shows the loading and error states of useData, then the content. */
export default function Load({ from, missing = 'This page does not exist any more.', children }) {
  if (from.loading) return <p className="page-loading" role="status">Loading…</p>;
  if (from.data === undefined) return <div className="empty"><p>{from.error}</p><button type="button" className="button" onClick={from.refresh}>Try again</button></div>;
  if (from.data === null) return <div className="empty"><p>{missing}</p></div>;
  return <>{from.error && <p className="error" role="alert">{from.error}</p>}{children(from.data)}</>;
}
