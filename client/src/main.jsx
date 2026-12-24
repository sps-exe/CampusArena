import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/baloo-2';
import './styles.css';
import App from './App';
import { recall } from './lib/storage';

// The demo makes new matches after a reload, so an address from before it leads nowhere.
if (recall('demo') && /^\/(matches|tournaments|players)\/.{36}$/.test(location.pathname)) history.replaceState(null, '', '/matches');

createRoot(document.getElementById('root')).render(<StrictMode><App /></StrictMode>);
