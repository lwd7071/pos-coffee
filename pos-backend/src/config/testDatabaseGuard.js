const normalizeDatabaseUrl = (value) => value?.trim() ?? '';

const getDatabaseTarget = (databaseUrl) => {
  const parsedUrl = new URL(databaseUrl);
  const defaultPort = parsedUrl.protocol === 'postgresql:' ? '5432' : '';

  return [
    parsedUrl.protocol,
    parsedUrl.hostname.toLowerCase(),
    parsedUrl.port || defaultPort,
    parsedUrl.pathname.replace(/\/+$/, ''),
  ].join('//');
};

export const assertSafeTestDatabase = ({
  databaseUrl,
  testDatabaseUrl,
}) => {
  const normalizedDevelopmentUrl = normalizeDatabaseUrl(databaseUrl);
  const normalizedTestUrl = normalizeDatabaseUrl(testDatabaseUrl);

  if (!normalizedTestUrl) {
    throw new Error(
      'DATABASE_URL_TEST is required before integration tests can run.'
    );
  }

  if (!normalizedDevelopmentUrl) {
    throw new Error(
      'DATABASE_URL is required to verify that the test database is isolated.'
    );
  }

  if (normalizedTestUrl === normalizedDevelopmentUrl) {
    throw new Error(
      'DATABASE_URL_TEST must not match DATABASE_URL. Use an isolated test database.'
    );
  }

  if (
    getDatabaseTarget(normalizedTestUrl) ===
    getDatabaseTarget(normalizedDevelopmentUrl)
  ) {
    throw new Error(
      'DATABASE_URL_TEST must not target the same database as DATABASE_URL.'
    );
  }

  return normalizedTestUrl;
};
