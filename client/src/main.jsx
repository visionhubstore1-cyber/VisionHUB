import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import './index.css';
import App from './App.jsx';
import { AuthProvider } from './Context/authContext.jsx';
import { CartProvider } from "./Context/cartContext";

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <CartProvider>
        <App/>
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>
);