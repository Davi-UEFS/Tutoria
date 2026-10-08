import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom'; // <--- 1. Importe o BrowserRouter
import { CssBaseline, ThemeProvider } from '@mui/material';


import App from './app/App';
import theme from './app/theme';

ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
        <BrowserRouter> {/* <--- 2. Envolva a aplicação aqui */}
            <ThemeProvider theme={theme}>
                <CssBaseline />
                <App />
            </ThemeProvider>
        </BrowserRouter>
    </React.StrictMode>
);