import postgres from "postgres"
import { ITimerInterval } from "./types";
import utils from "./utils";

if(!process.env.DB_USER) throw new Error("DB_USER not set");
if(!process.env.DB_PASSWORD) throw new Error("DB_PASSWORD not set");
if(!process.env.DB_DATABASE) throw new Error("DB_DATABASE not set");

const sql = postgres({
	host: process.env.DB_HOST || "localhost",
	port: process.env.DB_PORT ? parseInt(process.env.DB_PORT) : 5432,
	username: process.env.DB_USER,
	password: process.env.DB_PASSWORD,
	database: process.env.DB_DATABASE,
});


async function initDb() {
	console.log("init db");

	await sql`SET TIME ZONE 'UTC'`.execute();

	await sql`
        DO $$ BEGIN
            CREATE TYPE interval_type AS ENUM ('work', 'break');
        EXCEPTION
            WHEN duplicate_object THEN null;
        END $$;
        `.execute();


	await sql`
        DO $$ BEGIN
            CREATE TYPE timer_state AS ENUM ('running', 'paused', 'done');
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
			duration_paused   integer,
            session_index     integer,
            notes             text,
			state             timer_state,
			time_elapsed      integer,
			paused_at         timestamp,
			continued_at      timestamp
        );
    `;
	console.log("db init done");
}





async function getCurrentTimerInterval(userId: string): Promise<ITimerInterval | null> {

    const result = await sql`SELECT * FROM work_session WS, timer_interval TI WHERE WS.user_id = ${userId} AND WS.id = TI.work_session_id AND (state = 'running' OR state = 'paused')`;

	if (result.length > 0) {
		const timer: ITimerInterval | null = {
			id: result[0].id,
			work_session_id: result[0].work_session_id,
			type: result[0].type,
			timer_start: new Date(result[0].timer_start + 'Z').getTime(), // Convert to local time by adding 2 hours (for example)
			timer_end: result[0].timer_end? result[0].timer_end.getTime() : null,
			planned_duration: result[0].planned_duration,
			session_index: result[0].session_index,
			notes: result[0].notes || "",
			state: result[0].state,
			time_elapsed: result[0].time_elapsed || 0,
			duration_paused: result[0].duration_paused || 0,
			paused_at: result[0].paused_at ? new Date(result[0].paused_at + 'Z').getTime() : 0,
			continued_at: result[0].continued_at ? new Date(result[0].continued_at + 'Z').getTime() : 0,
		};

		return timer;
	}
    return null;
}

async function getTimerIntervals(userId: string): Promise<ITimerInterval[]> {
	const result = await sql`SELECT * FROM work_session WS, timer_interval TI WHERE WS.user_id = ${userId} AND WS.id = TI.work_session_id ORDER BY TI.timer_start DESC`;
	const timers: ITimerInterval[] = [];
	for (const row of result) {
		const timer: ITimerInterval = {
			id: row.id,
			work_session_id: row.work_session_id,
			type: row.type,
			timer_start: new Date(row.timer_start + 'Z').getTime(),
			timer_end: row.timer_end? row.timer_end.getTime() : null,
			planned_duration: row.planned_duration,
			session_index: row.session_index,
			notes: row.notes,
			state: row.state,
			time_elapsed: row.time_elapsed,
			duration_paused: row.duration_paused,
		};

		timers.push(timer);
	}
	return timers;
}

async function getRunningTimers(userId: string): Promise<ITimerInterval[]> {
	const result = await sql`SELECT * FROM work_session WS, timer_interval TI WHERE WS.user_id = ${userId} AND WS.id = TI.work_session_id AND (state = 'running' OR state = 'paused')`;

	const timers: ITimerInterval[] = [];

	for (const row of result) {
		const timer: ITimerInterval = {
			id: row.id,
			work_session_id: row.work_session_id,
			type: row.type,
			timer_start: new Date(row.timer_start + 'Z').getTime(),
			timer_end: row.timer_end? row.timer_end.getTime() : null, // Handle optional timer_end
			planned_duration: row.planned_duration,
			session_index: row.session_index,
			notes: row.notes,
			state: row.state,
			time_elapsed: row.time_elapsed,
			duration_paused: row.duration_paused,
		};

		timers.push(timer);
	}
	return timers;
}

async function getCurrentWorkSession(userId: string, timeout: number): Promise<string | null> {
	
	return null;
}

async function createNewWorkSession(userId: string): Promise<string> {
	const userResult = await sql`SELECT * FROM "user" WHERE id = ${userId}`;
	if (userResult.length === 0) {
		throw new Error("User not found");
	}

	const workSessionResult = await sql`INSERT INTO work_session (user_id) VALUES (${userId}) RETURNING id`;
	return workSessionResult[0].id;
}

async function createNewTimer(userId: string, duration: number, workSessionId: string, timertype: string): Promise<string> {
	const result = await sql`SELECT * FROM work_session WS WHERE WS.user_id = ${userId}`;
	if (result.length === 0) {
		throw new Error("No work session found");
	}

	const created = await sql`INSERT INTO timer_interval (work_session_id, type, timer_start, planned_duration, session_index, state, continued_at) VALUES (${workSessionId}, ${timertype}, now(), ${duration}, 0, 'running', now()) RETURNING id`;
	return created[0].id;
}

/**
 * Set state = done and timer_end for finished timers of the specified user
 * @param userId the userId to update the timers for
 */
async function updatePendingTimers(userId: string) {
	await sql`UPDATE timer_interval 
				SET state = 'done', 
					timer_end = timer_start + make_interval(secs => planned_duration / 1000) + 
						make_interval(secs => coalesce(duration_paused, 0) / 1000),
					time_elapsed = extract(epoch from now() - timer_start) * 1000
				WHERE state = 'running' AND now() - timer_start > 
				                            (make_interval(secs => planned_duration / 1000)
				                                 + make_interval(secs => coalesce(duration_paused, 0) / 1000));`;
}

export default {
    sql: sql,
    initDb: initDb,
    getCurrentTimerInterval: getCurrentTimerInterval,
    getRunningTimers: getRunningTimers,
	getTimerIntervals: getTimerIntervals,
	createNewTimer: createNewTimer,
	createNewWorkSession: createNewWorkSession,
	updatePendingTimers: updatePendingTimers,
}
