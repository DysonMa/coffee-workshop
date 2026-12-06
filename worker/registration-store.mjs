export function createRegistrationStore(database) {
  return {
    async add(details) {
      const registration = {
        id: crypto.randomUUID(),
        ...details,
        createdAt: new Date().toISOString(),
      };
      await database.prepare(
        'INSERT INTO registrations (id, name, email, session_id, created_at) VALUES (?, ?, ?, ?, ?)',
      ).bind(registration.id, registration.name, registration.email, registration.sessionId, registration.createdAt).run();
      return registration;
    },
    async list() {
      const { results } = await database.prepare(
        'SELECT id, name, email, session_id AS sessionId, created_at AS createdAt FROM registrations ORDER BY sequence ASC',
      ).all();
      if (!Array.isArray(results) || !results.every((row) => row && typeof row.id === 'string'
        && typeof row.name === 'string' && typeof row.email === 'string'
        && typeof row.sessionId === 'string' && typeof row.createdAt === 'string'
        && !Number.isNaN(Date.parse(row.createdAt)))) {
        throw new Error('D1 returned invalid registrations');
      }
      return results;
    },
  };
}
