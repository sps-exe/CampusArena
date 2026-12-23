// Runs the real database rules (supabase/migrations) in a Postgres that lives in memory.
// The demo and the tests both use it, so neither needs a server.

const AUTH = `
  create role anon; create role authenticated;
  create schema auth;
  create table auth.users (id uuid primary key default gen_random_uuid(), email text, raw_user_meta_data jsonb);
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('app.player', true), '')::uuid $$;
  grant usage on schema auth to authenticated;
`;

export async function createDatabase(PGlite, migrations, options) {
  const pg = await PGlite.create(options);
  await pg.exec(AUTH);
  for (const sql of migrations) await pg.exec(sql);

  const addPlayer = async (name, email, college) => {
    const { rows } = await pg.query('insert into auth.users (email, raw_user_meta_data) values ($1, $2) returning id', [email, { name, college }]);
    return rows[0].id;
  };

  // Calls one of the functions as a logged-in player, with the same rights as on the live site.
  const callAs = (player, name, args = {}) => pg.transaction(async (tx) => {
    await tx.query("select set_config('app.player', $1, true)", [player || '']);
    await tx.query('set local role authenticated');
    const keys = Object.keys(args);
    const { rows } = await tx.query(`select public.${name}(${keys.map((key, i) => `${key} => $${i + 1}`).join(', ')}) as result`, Object.values(args));
    return rows[0].result;
  });

  return { pg, addPlayer, callAs };
}
