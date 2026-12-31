import { describe, expect, it, vi } from 'vitest';
import { wrap } from '../../src/js/actions/base';
import type { RootState } from '../../src/js/reducers/rootReducer';
import store from '../../src/js/reducers/rootReducer';
import { NotifyError } from '../../src/js/reducers/ErrorReducer';

const getState = (): RootState => store.getState();

async function reportedFor(action: () => Promise<void>) {
    const dispatch = vi.fn();
    wrap(action)(dispatch, getState);
    await vi.waitFor(() => expect(dispatch).toHaveBeenCalled());
    return dispatch.mock.calls[0][0];
}

const loseConnection = () => Promise.reject(new TypeError('Failed to fetch'));

describe('wrap', () => {
    it('reports an unexpected failure of an action', async () => {
        const reported = await reportedFor(loseConnection);
        expect(reported.type).toBe(NotifyError.type);
        expect(reported.payload).toMatchObject({ status: -1, code: 'UNCAUGHT_ERROR' });
    });

    // useNotifier renders the title, and React can't render an Error object
    it('describes the failure with text', async () => {
        expect((await reportedFor(loseConnection)).payload.title).toBe('TypeError: Failed to fetch');
    });
});
