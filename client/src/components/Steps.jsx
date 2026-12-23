/** The road from start to finish, with the current step marked. */
export default function Steps({ steps, current }) {
  return (
    <ol className="steps">{steps.map((step, i) => (
      <li key={step} className={i < current ? 'done' : i === current ? 'now' : ''} aria-current={i === current ? 'step' : undefined}>
        <span className="step-mark">{i < current ? <svg viewBox="0 0 24 24" aria-label="Done"><path d="m5 13 5 5 9-11" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" /></svg> : i + 1}</span>
        {step}
      </li>
    ))}</ol>
  );
}
