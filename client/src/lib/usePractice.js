import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { startDemo, useSession } from './api';

/** The "Try it now" button: opens practice mode and goes to the games. */
export function usePractice() {
  const navigate = useNavigate();
  const status = useSession((s) => s.status);
  const [opening, setOpening] = useState(false);
  const [error, setError] = useState('');

  const practise = async () => {
    setOpening(true);
    setError('');
    try {
      if (status !== 'demo') await startDemo();
      navigate('/matches');
    } catch (failure) {
      setError(failure.message);
      setOpening(false);
    }
  };
  return { practise, opening, error };
}
