import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { backofficeDestination, redirectToBackoffice } from '../backoffice/portal.js';

test('each Pages backoffice entry opens the corresponding authoritative admin page', () => {
    for (const page of ['index.html', 'accounts.html', 'report.html']) {
        let destination;
        const location = {
            pathname: '/backoffice/' + page,
            href: 'https://rapigenhc.github.io/backoffice/' + page,
            replace: url => { destination = url; }
        };
        redirectToBackoffice(location);
        assert.equal(destination, 'http://reservation.rapigenhc.com/backoffice/' + page);
        const html = fs.readFileSync(new URL('../backoffice/' + page, import.meta.url), 'utf8');
        assert.ok(html.includes('content="0;url=' + destination + '"'));
        assert.ok(html.includes('href="' + destination + '"'));
        assert.ok(!html.includes('firebase') && !html.includes('adminPw'));
    }
});

test('redirects only use known admin pages and do not forward query credentials', () => {
    assert.equal(backofficeDestination('https://untrusted.invalid/'), backofficeDestination());
    assert.equal(backofficeDestination('../private/.env'), backofficeDestination());
    let destination;
    redirectToBackoffice({
        pathname: '/backoffice/', href: 'https://rapigenhc.github.io/backoffice/?token=example',
        replace: url => { destination = url; }
    });
    assert.equal(destination, backofficeDestination());
    assert.ok(!destination.includes('token'));
});

test('legacy cached pages receive forwarding scripts instead of Firebase data clients', () => {
    for (const file of ['admin.js', 'report.js']) {
        const source = fs.readFileSync(new URL('../backoffice/' + file, import.meta.url), 'utf8');
        assert.ok(source.includes("import './portal.js?v=20261210-1'"));
        assert.ok(!source.includes('firebase') && !source.includes('getDocs'));
    }
});

test('a canonical destination does not redirect to itself', () => {
    const destination = backofficeDestination('accounts.html');
    redirectToBackoffice({
        pathname: '/backoffice/accounts.html', href: destination,
        replace: () => assert.fail('must not loop')
    });
});
