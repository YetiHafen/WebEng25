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
		state: "running",
		time_elapsed: 0,
	};

	if (result.length > 0) {
		timer.timer_start = utils.dbTimeToLocalUnix(result[0].timer_start);
		timer.timer_end = utils.dbTimeToLocalUnix(result[0].timer_end);
		timer.planned_duration = result[0].planned_duration;
		timer.session_index = result[0].session_index;
		timer.notes = result[0].notes;
		timer.state = result[0].state;
		timer.time_elapsed = result[0].time_elapsed;
		timer.type = result[0].type;
	}
    return null;
}

async function getTimerIntervals(userId: string): Promise<ITimerInterval[]> {
	const result = await sql`SELECT * FROM work_session WS, timer_interval TI WHERE WS.user_id = ${userId} AND WS.id = TI.work_session_id`;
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
			state: row.state,
			time_elapsed: row.time_elapsed,
		};
		timers.push(timer);
	}
	return timers;
}

async function getRunningTimers(userId: string): Promise<ITimerInterval[]> {
	const result = await sql`SELECT * FROM work_session WS, timer_interval TI WHERE WS.user_id = ${userId} AND WS.id = TI.work_session_id AND state = 'running'`;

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
			state: row.state,
			time_elapsed: row.time_elapsed,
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

async function createNewTimer(userId: string, duration: number, workSessionId: string): Promise<string> {
	const result = await sql`SELECT * FROM work_session WS WHERE WS.user_id = ${userId}`;
	if (result.length === 0) {
		throw new Error("No work session found");
	}

	await sql`INSERT INTO timer_interval (work_session_id, type, timer_start, planned_duration, session_index, state) VALUES (${workSessionId}, 'work', now(), ${duration}, 0, 'running') RETURNING id`;
	const timerId = result[0].id;
	return timerId;
}

export default {
    sql: sql,
    initDb: initDb,
    getCurrentTimerInterval: getCurrentTimerInterval,
    getRunningTimers: getRunningTimers,
	getTimerIntervals: getTimerIntervals,
	createNewTimer: createNewTimer,
	createNewWorkSession: createNewWorkSession,
}
