import './lib/storage';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/baloo-2';
import '@fontsource/alfa-slab-one/latin-400.css';
import './styles.css';
import App from './App';

// The demo makes new matches after a reload, so an address from before it leads nowhere.
if (sessionStorage.getItem('demo') && /^\/(matches|tournaments|players)\/.{36}$/.test(location.pathname)) history.replaceState(null, '', '/matches');

createRoot(document.getElementById('root')).render(<StrictMode><App /></StrictMode>);
