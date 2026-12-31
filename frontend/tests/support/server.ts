import { setupServer } from 'msw/node';

// Fake backend. Tests add the responses they need with server.use(...)
export const server = setupServer();
