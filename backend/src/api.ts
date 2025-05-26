import express from "express";
import database from "./database";
import utils from "./utils";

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

		let runningTimers = await database.getRunningTimers(req.user.id);

		// check if there are timers marked as running but time is already up
		for (const timer of runningTimers) {
			const now = new Date();
			const elapsed = now.getTime() - timer.timer_start;
			console.log("elapsed", elapsed)
			if (elapsed > timer.planned_duration) {
				await database.sql`UPDATE timer_interval
								   SET state = 'done', 
								       timer_end = timer_start + make_interval(secs => planned_duration / 1000) + 
								                   make_interval(secs => coalesce(duration_paused, 0) / 1000)
								   WHERE id = ${timer.id}`;
			}
		}

		// check for running timers again
		runningTimers = await database.getRunningTimers(req.user.id);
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

		res.json({
			message: `Timer started with work duration ${duration}`,
			duration
		});

		const timerId = await database.createNewTimer(req.user.id, duration, workSessionId);

	},
	stopTimer: async (req: express.Request, res: express.Response) => {
		if (!req.user) {
			res.status(401).send("Not Authenticated");
			return;
		}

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

		const timers = await database.getTimerIntervals(req.user.id);
		res.json(timers);
	},
	currentTimer: async (req: express.Request, res: express.Response) => {
		if (!req.user) {
			res.status(401).send("Not Authenticated");
			return;
		}

		const timers = await database.getRunningTimers(req.user.id);

		if (timers.length === 0) {
			res.status(200).json({message: "No running timer found"});
			return;
		}

		res.json(timers[0]);
	}
}
