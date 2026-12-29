export default function Search({ value, onChange, label }) {
  return <input type="search" className="search" value={value} onChange={(event) => onChange(event.target.value)} aria-label={label} placeholder={label} maxLength={60} />;
}
