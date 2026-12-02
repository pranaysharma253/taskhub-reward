import postgres from "postgres";

type DatabaseClient = ReturnType<typeof postgres>;

let client: DatabaseClient | undefined;

function getDatabase(): DatabaseClient {
  if (client) return client;

  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not configured");
  }

  client = postgres(connectionString, {
    ssl: "require",
    max: 5,
    idle_timeout: 20,
    connect_timeout: 10,
    prepare: false,
  });

  return client;
}

// Defer connection configuration until a route actually uses the database.
// Next.js evaluates route modules during build, when runtime secrets may not exist.
export const db = new Proxy((() => undefined) as unknown as DatabaseClient, {
  apply(_target, thisArg, argumentsList) {
    return Reflect.apply(getDatabase(), thisArg, argumentsList);
  },
  get(_target, property) {
    const database = getDatabase();
    const value = Reflect.get(database, property, database);
    return typeof value === "function" ? value.bind(database) : value;
  },
});
