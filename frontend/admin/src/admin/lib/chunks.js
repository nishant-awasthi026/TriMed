// Lazy chunks, in one place so any screen can start loading the next one early
export const loadDashboard = () => import('../pages/Dashboard.jsx');
export const loadWelcome = () => import('../pages/Welcome.jsx');
export const loadDetails = () => import('../tabs/Details.jsx');
export const loadQr = () => import('../tabs/QrTab.jsx');
export const loadCatalog = () => import('../data/catalog.js');
