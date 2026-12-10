export const BACKOFFICE_URL = 'http://reservation.rapigenhc.com/backoffice/';

export function backofficeDestination(page = 'index.html') {
    const allowed = ['index.html', 'accounts.html', 'report.html'];
    return new URL(allowed.includes(page) ? page : 'index.html', BACKOFFICE_URL).href;
}

export function redirectToBackoffice(location) {
    const page = location.pathname.split('/').pop() || 'index.html';
    const destination = backofficeDestination(page);
    if (location.href !== destination) location.replace(destination);
    return destination;
}

if (typeof window !== 'undefined') redirectToBackoffice(window.location);
