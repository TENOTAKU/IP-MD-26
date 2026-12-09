import { Elysia } from 'elysia';

type DemoUser = {
  id: string;
  role: 'buyer' | 'admin';
};

// Demo-only sessions: public and guessable. Never use for real users.
const demoSessions = new Map<string, DemoUser>([
  ['week7-test-buyer', { id: 'buyer-01', role: 'buyer' }],
  ['week7-test-admin', { id: 'admin-01', role: 'admin' }]
]);

export const authDemoRoutes = new Elysia({ name: 'week7-auth-demo' })
  // Runs per request: read cookie -> look up session -> add currentUser to context
  .derive(({ cookie: { demo_session } }) => {
    const sessionId = demo_session?.value;
    const currentUser =
      typeof sessionId === 'string'
        ? demoSessions.get(sessionId) ?? null
        : null;

    return { currentUser };
  })
  .get('/api/v1/week7/demo/resources', ({ currentUser, status }) => {
    if (!currentUser) {
      return status(401, { error: { code: 'UNAUTHENTICATED' } });
    }

    return {
      data: [
        { id: 'res-201', code: 'ADP-USB-C-01', name: 'USB-C Adapter' },
        { id: 'res-202', code: 'KBD-WL-02', name: 'Wireless Keyboard' }
      ]
    };
  })
  .get('/api/v1/week7/demo/admin/audit', ({ currentUser, status }) => {
    // Authentication first: unknown caller -> 401
    if (!currentUser) {
      return status(401, { error: { code: 'UNAUTHENTICATED' } });
    }

    // Authorization second: known caller without admin role -> 403
    if (currentUser.role !== 'admin') {
      return status(403, { error: { code: 'FORBIDDEN' } });
    }

    return { data: { allowed: true } };
  });