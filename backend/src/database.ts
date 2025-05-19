import postgres from "postgres"


export const sql = postgres({
	host: 'localhost',
	port: 5432,
	username: 'root',
	password: 'root',
	database: 'timer',
});


export async function initDb() {
	console.log("init db");
	await sql`
        DO $$ BEGIN
            CREATE TYPE interval_type AS ENUM ('work', 'break');
        EXCEPTION
            WHEN duplicate_object THEN null;
        END $$;
        `.execute();

	await sql`CREATE TABLE IF NOT EXISTS "user" (id uuid primary key default gen_random_uuid());`.execute();

	await sql`CREATE TABLE IF NOT EXISTS work_session (id uuid primary key default gen_random_uuid(), user_id uuid references "user");`.execute();

	await sql`
        CREATE TABLE IF NOT EXISTS timer_interval
        (
            id               uuid
                primary key
                default gen_random_uuid(),
            work_session_id  uuid not null
                references work_session,
            type              interval_type,
            timer_start       timestamp,
            timer_end         timestamp,
            planned_duration  interval,
            session_index     integer,
            notes             text,
			running           boolean,
			time_elapsed      interval
        );
    `;
	console.log("db init done");
}

