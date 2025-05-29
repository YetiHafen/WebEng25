import express from "express";
import database from "./database";

export default {
	hello: async (req: express.Request, res: express.Response) => {
		if (!req.user) {
			res.status(401).send("Not Authenticated");
			return;
		}
		res.json({message: `Hello from the server! Your user id is ${req.user?.id} and username is ${req.user?.name}. Current UTC time is ${new Date().toISOString()}`});
	},
	startTimer: async (req: express.Request, res: express.Response) => {
		if (!req.user) {
			res.status(401).send("Not Authenticated");
			return;
		}

		// change state of finished timer to done
		await database.updatePendingTimers(req.user.id);

		// check for running timers again
		const runningTimers = await database.getRunningTimers(req.user.id);
		if (runningTimers.length > 0) {
			res.status(400).send("Timer already running");
			return;
		}

		const timerIntervalsYoungerThanOneHour = await database.sql`SELECT * FROM timer_interval WHERE timer_end > now() - interval '1 hour'`;

		const workSessionId: string =
			timerIntervalsYoungerThanOneHour.length > 0 ?
				timerIntervalsYoungerThanOneHour[0].work_session_id : await database.createNewWorkSession(req.user.id);
		

		if(!req.body) {
			res.status(400).send("No duration provided");
			return;
		}
		const { duration }: { duration: number } = req.body;

		const timerId = await database.createNewTimer(req.user.id, duration, workSessionId);

		res.json({
			message: `Timer started with work duration ${duration}`,
			duration: duration,
			timer_id: timerId,
		});

	},
	stopTimer: async (req: express.Request, res: express.Response) => {
		if (!req.user) {
			res.status(401).send("Not Authenticated");
			return;
		}

		await database.updatePendingTimers(req.user.id);
		const timer = await database.getCurrentTimerInterval(req.user.id);

		console.log("Stopping timer", timer);

		if (!timer || timer.state !== 'running') {
			res.status(400).json({error: "No running timer found"});
			return;
		}

		await database.sql`UPDATE timer_interval SET timer_end = now(), state = 'done' WHERE id = ${timer.id}`;


		res.json({
			message: "Timer stopped",
			id: timer.id,
		});
	},
	pauseTimer: async (req: express.Request, res: express.Response) => {
		if (!req.user) {
			res.status(401).send("Not Authenticated");
			return;
		}

		await database.updatePendingTimers(req.user.id);

		const timer = await database.getCurrentTimerInterval(req.user.id)

		if (!timer || timer.state !== 'running') {
			res.status(400).json({error: "No running timer found"});
			return;
		}

		const now = new Date().getTime();
		const timeElapsed = now - timer.timer_start - timer.duration_paused;
		console.log("Time elapsed for pause:", now, timer.timer_start, timer.duration_paused, timeElapsed);

		const result = await database.sql`SELECT * FROM timer_interval WHERE state = 'running' LIMIT 1`;
		if (result.length === 0) {
			res.status(400).json({error: "No running timer found"});
			return;
		}

		await database.sql`UPDATE timer_interval SET state = 'paused', time_elapsed = ${timeElapsed} WHERE id = ${timer.id}`;

		res.json({message: "Timer paused", timeElapsed: timeElapsed});
	},
	continueTimer: async (req: express.Request, res: express.Response) => {
		if (!req.user) {
			res.status(401).send("Not Authenticated");
			return;
		}

		await database.updatePendingTimers(req.user.id);

		const timer = await database.getCurrentTimerInterval(req.user.id);

		if (!timer || timer.state !== 'paused') {
			res.status(400).json({error: "No paused timer found"});
			return;
		}

		const now = new Date().getTime();
		const durationPaused = now - timer.timer_start - timer.time_elapsed;
		console.log("Duration paused for continue:", durationPaused);

		await database.sql`UPDATE timer_interval SET state = 'running', duration_paused = ${durationPaused} WHERE id = ${timer.id}`;

		res.json({message: "Timer continued", durationPaused: durationPaused});
	},
	listTimers: async (req: express.Request, res: express.Response) => {
		if (!req.user) {
			res.status(401).send("Not Authenticated");
			return;
		}

		await database.updatePendingTimers(req.user.id);

		const timers = await database.getTimerIntervals(req.user.id);
		res.json(timers);
	},
	currentTimer: async (req: express.Request, res: express.Response) => {
		if (!req.user) {
			res.status(401).send("Not Authenticated");
			return;
		}

		await database.updatePendingTimers(req.user.id);
		const timers = await database.getRunningTimers(req.user.id);

		if (timers.length === 0) {
			res.status(204).json({message: "No running timer found"});
			return;
		}

		res.json(timers[0]);
	},
	listHistory: async (req: express.Request, res: express.Response) => {
		if (!req.user) {
			res.status(401).send("Not Authenticated");
			return;
		}

		await database.updatePendingTimers(req.user.id);

		const result = await database.sql`
			SELECT * FROM work_session WS
			JOIN timer_interval TI ON WS.id = TI.work_session_id
			JOIN "user" US ON US.id = WS.user_id
			WHERE US.id = ${req.user.id}
			ORDER BY TI.timer_start DESC
		`;

		console.log("History result", result);
		res.json(result);
	},
	clearHistory: async (req: express.Request, res: express.Response) => {
		if (!req.user) {
			res.status(401).send("Not Authenticated");
			return;
		}

		await database.sql`DELETE FROM timer_interval WHERE work_session_id IN (SELECT id FROM work_session WHERE user_id = ${req.user.id})`;
		await database.sql`DELETE FROM work_session WHERE user_id = ${req.user.id}`;

		res.json({message: "History cleared"});
	}
}
