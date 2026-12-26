import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { delay } from 'msw/utils/delay';
import { describe, expect, it } from 'vitest';
import { renderApp } from '../support/app';
import { server } from '../support/server';

// What the real backend can't be made to do on demand
describe('When the backend fails', () => {
    it('the app reports an error page from a proxy', async () => {
        server.use(http.all('/api/*', () => new HttpResponse('<html>Bad gateway</html>', { status: 502 })));
        renderApp('/settings');
        const [alert] = await screen.findAllByRole('alert');
        expect(alert).toHaveTextContent('BACKEND_ERROR (502)');
    });

    it('the app reports a malformed answer', async () => {
        server.use(http.all('/api/*', () => new HttpResponse('{"settings":')));
        renderApp('/settings');
        const [alert] = await screen.findAllByRole('alert');
        expect(alert).toHaveTextContent('API_INVALID_OBJECT (615)');
    });

    it('the app stays usable while answers are outstanding', async () => {
        server.use(http.all('/api/*', () => delay('infinite')));
        renderApp('/accounts');
        expect(screen.getByRole('button', { name: 'Add account' })).toBeInTheDocument();
        expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });

    it('the overview reports a failed financial evaluation', async () => {
        server.use(
            http.get('/api/reports/evaluation', () => new HttpResponse('Internal error', { status: 500 })),
            http.all('/api/*', () => delay('infinite'))
        );
        renderApp('/');
        // Covers the page while the evaluation is loading
        const card = screen.getByText('Overall financial grade').closest<HTMLElement>('.MuiCard-root');
        const overlay = within(card!).getByRole('progressbar', { hidden: true });
        expect(overlay).toBeVisible();
        expect(await screen.findByRole('alert')).toHaveTextContent('BACKEND_ERROR (500)');
        await waitFor(() => expect(overlay).not.toBeVisible());
    });

    it('the app reports a lost connection', async () => {
        server.use(http.all('/api/*', () => HttpResponse.error()));
        renderApp('/settings');
        const [alert] = await screen.findAllByRole('alert');
        expect(alert).toHaveTextContent('UNCAUGHT_ERROR');
        expect(screen.getByRole('tab', { name: 'Settings' })).toBeInTheDocument();
    });
});
