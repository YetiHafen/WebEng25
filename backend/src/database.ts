import postgres from "postgres"
import { ITimerInterval } from "./types";
import utils from "./utils";


const sql = postgres({
	host: 'localhost',
	port: 5432,
	username: 'root',
	password: 'root',
	database: 'timer',
});


async function initDb() {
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
            planned_duration  integer,
            session_index     integer,
            notes             text,
			running           boolean,
			time_elapsed      integer
        );
    `;
	console.log("db init done");
}




async function getCurrentTimerInterval(userId: string): Promise<ITimerInterval | null> {

    const result = await sql`SELECT * FROM work_session WS, timer_interval TI WHERE WS.user_id = ${userId} AND WS.id = TI.work_session_id AND running = true`;

	const timer: ITimerInterval | null = {
		id: "",
		work_session_id: "",
		type: "work",
		timer_start: -1,
		timer_end: -1,
		planned_duration: 0,
		session_index: 0,
		notes: "",
		running: false,
		time_elapsed: 0,
	};

	if (result.length > 0) {
		timer.timer_start = utils.dbTimeToLocalUnix(result[0].timer_start);
		timer.timer_end = utils.dbTimeToLocalUnix(result[0].timer_end);
		timer.planned_duration = result[0].planned_duration;
		timer.session_index = result[0].session_index;
		timer.notes = result[0].notes;
		timer.running = result[0].running;
		timer.time_elapsed = result[0].time_elapsed;
		timer.type = result[0].type;
	}
    return null;
}


async function getRunningTimers(userId: string): Promise<ITimerInterval[]> {
	const result = await sql`SELECT * FROM work_session WS, timer_interval TI WHERE WS.user_id = ${userId} AND WS.id = TI.work_session_id AND running = true`;

	const timers: ITimerInterval[] = [];

	for (const row of result) {
		const timer: ITimerInterval = {
			id: row.id,
			work_session_id: row.work_session_id,
			type: row.type,
			timer_start: utils.dbTimeToLocalUnix(row.timer_start),
			timer_end: utils.dbTimeToLocalUnix(row.timer_end),
			planned_duration: row.planned_duration,
			session_index: row.session_index,
			notes: row.notes,
			running: row.running,
			time_elapsed: row.time_elapsed,
		};
		timers.push(timer);
	}
	return timers;
}


export default {
    sql: sql,
    initDb: initDb,
    getCurrentTimerInterval: getCurrentTimerInterval,
    getRunningTimers: getRunningTimers,
}
