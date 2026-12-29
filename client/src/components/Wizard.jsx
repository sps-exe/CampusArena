import { useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { wizard } from '../lib/wizard';

// A double tap must not answer two questions.
const tooSoon = (shownAt) => performance.now() - shownAt.current < 350;

/**
 * Asks one question at a time. The step is part of the address, so the browser's Back button works too.
 * questions: [{ title, hint, options: [{ label, hint, picture, value }], pick(value), input }]
 * After the last question the children are shown, which is where the player confirms.
 */
export default function Wizard({ questions, start = 0, ready, children }) {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const heading = useRef(null);
  const shownAt = useRef(0);
  const wanted = Number(params.get('step')) || start;
  // After a reload, or Back from the new game, the answers are gone.
  const stale = wanted > start && !ready;
  const step = stale ? start : Math.min(Math.max(wanted, start), questions.length);
  const unwound = useRef(0);
  const question = questions[step];
  useEffect(() => { shownAt.current = performance.now(); heading.current?.focus(); window.scrollTo(0, 0); }, [step]);

  // Takes the old questions out of the Back button's way: to the first one, or right past them after a game was made.
  useEffect(() => {
    if (!stale) {
      if (wanted <= start) wizard.made = false;
      return;
    }
    if (unwound.current === wanted) return;
    unwound.current = wanted;
    const pages = Math.min(window.history.state?.idx ?? 0, wanted - start + (wizard.made ? 1 : 0));
    if (pages) navigate(-pages);
    else setParams((old) => { old.delete('step'); return old; }, { replace: true });
  }, [stale, wanted, start, navigate, setParams]);
  // Opened from a link there is nothing to go back to inside the app.
  const back = () => (window.history.state?.idx > 0 ? navigate(-1) : navigate('..', { relative: 'path' }));

  const next = () => {
    if (tooSoon(shownAt)) return;
    setParams((old) => { old.set('step', step + 1); return old; });
  };

  return (
    <div className="wizard">
      <div className="wizard-top">
        <button type="button" className="button button-small" onClick={back}>Back</button>
        <progress max={questions.length} value={step} aria-label={`Question ${Math.min(step + 1, questions.length)} of ${questions.length}`} />
      </div>
      {question ? (
        <>
          <h1 ref={heading} tabIndex={-1}>{question.title}</h1>
          {question.hint && <p className="lead">{question.hint}</p>}
          {question.options && <div className={`options${question.options[0].picture ? ' options-pictures' : ''}`}>{question.options.map((option) => (
            <button key={option.label} type="button" className="option" onClick={() => { if (!tooSoon(shownAt)) { question.pick(option.value); next(); } }}>
              {option.picture}<strong>{option.label}</strong>{option.hint && <span>{option.hint}</span>}
            </button>
          ))}</div>}
          {question.input && <form onSubmit={(event) => { event.preventDefault(); next(); }}>{question.input}<button className="button button-main">Next</button></form>}
        </>
      ) : <div ref={heading} tabIndex={-1}>{children}</div>}
    </div>
  );
}
