import express from "express";
import database from "./database.ts";
import timer from "./timer.ts";

export default {
	hello: async (req: express.Request, res: express.Response) => {
		if (!req.user) {
			res.status(401).send("Not Authenticated");
			return;
		}
		res.json({
			message: `Hello from the server! Your user id is ${req.user?.id} and username is ${req.user?.name}. Current UTC time is ${new Date().toISOString()}`,
		});
	},
	startTimer: async (req: express.Request, res: express.Response) => {
		if (!req.user) {
			res.status(401).send("Not Authenticated");
			return;
		}

		if (!req.body) {
			res.status(400).send("No duration provided");
			return;
		}
		const { duration }: { duration: number } = req.body;

		const creation = await timer.startTimer(req.user.id, duration);

		if (creation.success) {
			res.json({
				message: `Timer started with work duration ${duration}`,
				duration: duration,
				timer_id: creation.timerId,
			});
		} else {
			res.status(400).send(creation.errorText);
		}
	},
	stopTimer: async (req: express.Request, res: express.Response) => {
		if (!req.user) {
			res.status(401).json({ error: "Not Authenticated" });
			return;
		}

		const stopResult = await timer.stopTimer(req.user.id);

		if (!stopResult.success) {
			res.status(400).json({ error: stopResult.errorText });
			return;
		}

		res.status(200).json({
			message: "Timer stopped",
		});
	},
	pauseTimer: async (req: express.Request, res: express.Response) => {
		if (!req.user) {
			res.status(401).json({ error: "Not Authenticated" });
			return;
		}

		const result = await timer.pauseTimer(req.user.id);

		if (!result.success) {
			res.status(400).json({ error: result.errorText });
			return;
		}
		res.json({ message: "Timer paused", timeElapsed: result.timeElapsed });
	},
	continueTimer: async (req: express.Request, res: express.Response) => {
		if (!req.user) {
			res.status(401).json({ error: "Not Authenticated" });
			return;
		}

		const result = await timer.continueTimer(req.user.id);
		if (!result.success) {
			res.status(400).json({ error: result.errorText });
			return;
		}

		res.json({
			message: "Timer continued",
			newDurationPaused: result.newDurationPaused,
		});
	},
	pauseContinueStart: async (req: express.Request, res: express.Response) => {
		if (!req.user) {
			res.status(401).json({ error: "Not Authenticated" });
			return;
		}
		let pauseDuration = 5 * 60 * 1000;

		await database.updatePendingTimers(req.user.id);
		const currentTimer = await database.getCurrentTimerInterval(req.user.id);

		if (currentTimer) {
			if (currentTimer.state === "running") {
				await timer.pauseTimer(req.user.id);
			} else if (currentTimer.state === "paused") {
				await timer.continueTimer(req.user.id);
			}
		} else {
			let duration: number;

			try {
				const minutes = parseInt(req.body.minutes);
				const seconds = parseInt(req.body.seconds);
				duration = (minutes * 60 + seconds) * 1000;

				const pauseMinutes = parseInt(req.body.pauseMinutes);
				const pauseSeconds = parseInt(req.body.pauseSeconds);
				pauseDuration = (pauseMinutes * 60 + pauseSeconds) * 1000;
			} catch {
				res.status(400).json({ error: "Invalid duration provided" });
				return;
			}

			await timer.startTimer(req.user.id, duration, pauseDuration);
		}

		res.json({
			message: "Timer started or paused/continued",
		});
	},
	listTimers: async (req: express.Request, res: express.Response) => {
		if (!req.user) {
			res.status(401).json({ error: "Not Authenticated" });
			return;
		}

		await database.updatePendingTimers(req.user.id);

		const timers = await database.getTimerIntervals(req.user.id);
		res.json(timers);
	},
	currentTimer: async (req: express.Request, res: express.Response) => {
		if (!req.user) {
			res.status(401).json({ error: "Not Authenticated" });
			return;
		}

		await database.updatePendingTimers(req.user.id);
		const timers = await database.getRunningTimers(req.user.id);

		if (timers.length === 0) {
			res.status(204).json({ message: "No running timer found" });
			return;
		}

		res.json(timers[0]);
	},
	listHistory: async (req: express.Request, res: express.Response) => {
		if (!req.user) {
			res.status(401).json({ error: "Not Authenticated" });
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

		res.json(result);
	},
	clearHistory: async (req: express.Request, res: express.Response) => {
		if (!req.user) {
			res.status(401).json({ error: "Not Authenticated" });
			return;
		}

		await database.sql`DELETE FROM timer_interval WHERE work_session_id IN (SELECT id FROM work_session WHERE user_id = ${req.user.id})`;
		await database.sql`DELETE FROM work_session WHERE user_id = ${req.user.id}`;

		res.json({ message: "History cleared" });
	},
};
