import './styles/main.css';
import './styles/placeholder.css';
import { createApp } from './app/app.js';

const appRoot = document.querySelector('#app');

if (!appRoot) {
  throw new Error('The application root element was not found.');
}

createApp(appRoot);
