import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'fs';
import { dirname, join } from 'path';
import { applyPreferences, BACKEND_URL, connectDatabase, readPreferences, resetDatabase } from './backend';

const HINT = 'Start both, or run "npm run test:unit" for the tests that need neither.';

// The original settings stay here until they are restored, so the run after an interrupted one can still do that
const ORIGINAL = join(__dirname, '..', '..', 'node_modules', '.cache', 'mdg-tests', 'preferences.json');

export default async function setup() {
    const current = await readPreferences().catch(e => {
        throw new Error(`The backend is not answering on ${BACKEND_URL}. ${HINT}`, { cause: e });
    });
    const database = await connectDatabase().catch(e => {
        throw new Error(`PostgreSQL is not answering on localhost:5432. ${HINT}`, { cause: e });
    });
    if (!existsSync(ORIGINAL)) {
        mkdirSync(dirname(ORIGINAL), { recursive: true });
        writeFileSync(ORIGINAL, JSON.stringify(current));
    }

    return async () => {
        await resetDatabase(database);
        await database.end();
        await applyPreferences(JSON.parse(readFileSync(ORIGINAL, 'utf8')));
        rmSync(ORIGINAL);
    };
}
