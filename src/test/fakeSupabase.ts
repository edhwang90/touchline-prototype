/** One query a fake Supabase client saw: its table, then each builder call with its arguments. */
export interface FakeQuery {
  table: string;
  calls: [method: string, ...args: unknown[]][];
}

/**
 * Stands in for the Supabase client's `from()` in tests with mocks off. Every query resolves to
 * all of its table's rows, whatever the filters, and is recorded in `queries` so a test can check
 * what the app asked for.
 */
export const createFakeSupabase = (tables: Record<string, unknown[]>) => {
  const queries: FakeQuery[] = [];
  const from = (table: string) => {
    const query: FakeQuery = { table, calls: [] };
    queries.push(query);
    const rows = tables[table] ?? [];
    const builder: object = new Proxy(
      {},
      {
        get: (_target, method) =>
          method === 'then'
            ? (resolve: (result: unknown) => void) =>
                resolve({ data: rows, error: null, count: rows.length })
            : (...args: unknown[]) => {
                query.calls.push([String(method), ...args]);
                return builder;
              },
      },
    );
    return builder;
  };
  return { supabase: { from }, queries };
};
