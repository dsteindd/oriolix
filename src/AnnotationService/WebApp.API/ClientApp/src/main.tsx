import 'bootstrap/dist/css/bootstrap.css';
import 'leaflet/dist/leaflet.css';
import './main.css';
import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import {Provider} from 'react-redux';
import {BrowserRouter} from 'react-router';
import {App} from './App';
import {createStore} from './store';

createRoot(document.getElementById('root')!).render(
    <StrictMode>
        <Provider store={createStore()}>
            <BrowserRouter>
                <App/>
            </BrowserRouter>
        </Provider>
    </StrictMode>
);
