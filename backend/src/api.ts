import express from "express";
import database from "./database";
import utils from "./utils";

export default {
	hello: async (req: express.Request, res: express.Response) => {
		if (!req.user) {
			res.status(401).send("Not Authenticated");
			return;
		}
		res.json({message: `Hello from the server! Your user id is ${req.user?.id} and username is ${req.user?.name}`});
	},
	startTimer: async (req: express.Request, res: express.Response) => {
		if (!req.user) {
			res.status(401).send("Not Authenticated");
			return;
		}

		let runningTimers = await database.getRunningTimers(req.user.id);

		// check if there are timers marked as running but time is already up
		runningTimers.forEach(async (timer) => {
			const now = utils.datetimeToUTC(new Date());
			const elapsed = now.getTime() - timer.timer_start;
			if (elapsed > timer.planned_duration) {
				await database.sql`UPDATE timer_interval SET state = 'done' WHERE id = ${timer.id}`;
			}
		});

		// check for running timers again
		runningTimers = await database.getRunningTimers(req.user.id);
		if (runningTimers.length > 0) {
			res.status(400).send("Timer already running");
			return;
		}

		const timerIntervals = await database.getTimerIntervals(req.user.id);
		const timersOlderThanOneHour = timerIntervals.filter((timer) => timer.timer_end! <= utils.datetimeToUTC(new Date()).getTime() - 1000 * 60 * 60);

		let workSessionId = "";

		if (timersOlderThanOneHour.length > 0) {
			workSessionId = timersOlderThanOneHour[0].work_session_id;
		} else {
			workSessionId = await database.createNewWorkSession(req.user.id);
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

		const workSessionId = await database.createNewWorkSession(req.user.id);
		res.json({
			message: "Timer stopped",
			workSessionId
		});
	},
	pauseTimer: async (req: express.Request, res: express.Response) => {
		if (!req.user) {
			res.status(401).send("Not Authenticated");
			return;
		}
	},
	continueTimer: async (req: express.Request, res: express.Response) => {
		if (!req.user) {
			res.status(401).send("Not Authenticated");
			return;
		}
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
			res.status(200).send("Currently no running timers");
			return;
		}

		res.json(timers[0]);
	}
}
