import type { AppDispatch, GetStateFunc } from '../reducers/rootReducer';
import { NotifyError } from '../reducers/ErrorReducer';

export function wrap(fn: (dispatch: AppDispatch, getState: GetStateFunc) => Promise<void>) {
    return function (dispatch: AppDispatch, getState: GetStateFunc): void {
        fn(dispatch, getState).catch((error: unknown) => {
            dispatch(NotifyError({ status: -1, code: 'UNCAUGHT_ERROR', title: String(error) }));
        });
    };
}
