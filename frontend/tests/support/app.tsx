import React from 'react';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SnackbarProvider } from 'notistack';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { expect } from 'vitest';
import { resetEvaluationCache } from '../../src/js/api/Reports';
import Main from '../../src/js/components/Main';
import { createStore } from '../../src/js/reducers/rootReducer';

/** Renders the whole app, as app.tsx does, on the given page and with a store of its own. */
export function renderApp(path = '/') {
    resetEvaluationCache();
    const store = createStore();
    render(
        <MemoryRouter initialEntries={[path]}>
            <Provider store={store}>
                <SnackbarProvider>
                    <Main />
                </SnackbarProvider>
            </Provider>
        </MemoryRouter>
    );
    return store;
}

/** The clickable parts of all MUI Selects in a container, in page order. */
export function selects(container: HTMLElement = document.body): HTMLElement[] {
    return Array.from(container.querySelectorAll<HTMLElement>('[aria-haspopup="listbox"]'));
}

/** Picks an option in a MUI Select. An account flagged as favorite is listed twice, so the first match is used. */
export async function choose(select: HTMLElement, option: string | RegExp): Promise<void> {
    await userEvent.click(select);
    const list = await screen.findByRole('listbox');
    await userEvent.click(within(list).getAllByRole('option', { name: option })[0]);
    await waitFor(() => expect(list).not.toBeInTheDocument());
}
