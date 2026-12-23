import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';

/**
 * Asks one question at a time.
 * questions: [{ title, hint, options: [{ label, hint, picture, value }], pick(value), input }]
 * After the last question the children are shown, which is where the player confirms.
 */
export default function Wizard({ questions, start = 0, children }) {
  const [step, setStep] = useState(start);
  const navigate = useNavigate();
  const heading = useRef(null);
  const question = questions[step];
  useEffect(() => { heading.current?.focus(); window.scrollTo(0, 0); }, [step]);

  const back = () => (step > start ? setStep(step - 1) : navigate(-1));
  const next = () => setStep(step + 1);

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
            <button key={option.label} type="button" className="option" onClick={() => { if (question.pick(option.value) !== false) next(); }}>
              {option.picture}<strong>{option.label}</strong>{option.hint && <span>{option.hint}</span>}
            </button>
          ))}</div>}
          {question.input && <form onSubmit={(event) => { event.preventDefault(); next(); }}>{question.input}<button className="button button-main">Next</button></form>}
        </>
      ) : <div ref={heading} tabIndex={-1}>{children}</div>}
    </div>
  );
}
