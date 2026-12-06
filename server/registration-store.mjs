import { randomUUID } from 'node:crypto';

export function createRegistrationStore() {
  const registrations = [];

  return {
    add(details) {
      const registration = {
        id: randomUUID(),
        ...details,
        createdAt: new Date().toISOString(),
      };
      registrations.push(registration);
      return registration;
    },
    list() {
      return registrations.map((registration) => ({ ...registration }));
    },
    count() {
      return registrations.length;
    },
  };
}
