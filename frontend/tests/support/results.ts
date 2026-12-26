import type { Result } from 'ts-results';

export function expectOk<T, E>(result: Result<T, E>): T {
    if (!result.ok) {
        throw new Error('Expected Ok, got Err: ' + JSON.stringify(result.val));
    }
    return result.val;
}

export function expectErr<T, E>(result: Result<T, E>): E {
    if (result.ok) {
        throw new Error('Expected Err, got Ok: ' + JSON.stringify(result.val));
    }
    return result.val;
}
