import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';
import './output.css';
import {GoogleOAuthProvider} from '@react-oauth/google';
const root = ReactDOM.createRoot(document.getElementById('root'));
const clientId = '518324522848-2vbbq6919ust6godv1crljeuj0kcp2ig.apps.googleusercontent.com'
root.render(
  <React.StrictMode>
    <GoogleOAuthProvider clientId={clientId}>
    <App />
    </GoogleOAuthProvider>
  </React.StrictMode>
);
