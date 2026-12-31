import { http } from 'msw/http';
import { bypass } from 'msw/utils/bypass';
import { BACKEND_URL } from './backend';

let pending = 0;

// Does what the dev server's proxy does: /api/x goes to the real backend as /x
export const proxyToBackend = http.all('/api/*', async ({ request }) => {
    const { pathname, search } = new URL(request.url);
    const hasBody = request.method !== 'GET' && request.method !== 'HEAD';
    pending++;
    try {
        const response = await fetch(
            bypass(BACKEND_URL + pathname.replace(/^\/api/, '') + search, {
                method: request.method,
                headers: request.headers,
                body: hasBody ? await request.text() : undefined,
            })
        );
        // Read here, so a request counts as pending until its answer is complete
        const body = await response.arrayBuffer();
        return new Response(body.byteLength ? body : null, { status: response.status, headers: response.headers });
    } finally {
        pending--;
    }
});

const PAUSE_BETWEEN_CHAINED_REQUESTS = 25;

// The app fires requests nobody waits for. Let them finish, so they can't reach into the next test
export async function waitForPendingRequests(): Promise<void> {
    do {
        await new Promise(resolve => setTimeout(resolve, PAUSE_BETWEEN_CHAINED_REQUESTS));
    } while (pending > 0);
}
