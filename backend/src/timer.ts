import database from "./database";

export default {

	startTimer: async (userId: string, duration: number):
		Promise<{success: true, timerId: string} | {success: false, errorText: string}> => {
		// change state of finished timer to done
		await database.updatePendingTimers(userId);

		// check for running timers again
		const runningTimers = await database.getRunningTimers(userId);
		if (runningTimers.length > 0) {
			return {success: false, errorText: "Timer already running"};
		}

		const timerIntervalsYoungerThanOneHour =
			await database.sql`SELECT ti.work_session_id FROM timer_interval ti, work_session ws
								WHERE ws.id = ti.work_session_id
								AND ws.user_id = ${userId}
								AND timer_end > now() - interval '1 hour'`;

		const workSessionId: string =
			timerIntervalsYoungerThanOneHour.length > 0 ?
				timerIntervalsYoungerThanOneHour[0].work_session_id : await database.createNewWorkSession(userId);

		let timerType = 'work';
		const lastTimers = await database.getTimerIntervals(userId);
		if (lastTimers.length > 0) {
			const lastTimer = lastTimers[0];
			if (lastTimer.type === 'work') {
				timerType = 'break';
			}
		}

		const timerId = await database.createNewTimer(userId, duration, workSessionId, timerType);

		return {success: true, timerId: timerId};
	},
	stopTimer: async (userId: string): Promise<{ success: true } | { success: false, errorText: string }> => {
		await database.updatePendingTimers(userId);
		const timer = await database.getCurrentTimerInterval(userId);


		if (!timer) {
			return {success: false, errorText: "No running timer found"};
		}

		await database.sql`UPDATE timer_interval
						   SET timer_end = now(),
							   state     = 'done'
						   WHERE id = ${timer.id}`;
		return {success: true};
	},
	pauseTimer: async (userId: string):
		Promise<{ success: true, timeElapsed: number } | { success: false, errorText: string }> => {

		await database.updatePendingTimers(userId);

		const currentTimer = await database.getCurrentTimerInterval(userId);

		if (!currentTimer || currentTimer.state !== 'running') {
			return {success: false, errorText: "No running timer found"};
		}

		const result = await database.sql`
<<<<<<< HEAD
			UPDATE timer_interval
			SET state        = 'paused',
				time_elapsed = extract(epoch from ((now() - timer_start)) * 1000),
				paused_at    = now()
			WHERE id = ${currentTimer.id}
			RETURNING time_elapsed;`;
=======
					UPDATE timer_interval
					SET state = 'paused', time_elapsed = extract(epoch from ((now() - timer_start)) * 1000)
					WHERE id = ${currentTimer.id}
					RETURNING time_elapsed;`;
>>>>>>> ec87ab8 (Refactor timer logic by removing unused variables and console logs, and streamline database interactions for timer state updates.)

		const timeElapsed = result[0].time_elapsed;
		return {success: true, timeElapsed: timeElapsed}
	},
	continueTimer: async (userId: string):
		Promise<{ success: true, newDurationPaused: number } | { success: false, errorText: string }> => {
		await database.updatePendingTimers(userId);

		const timer = await database.getCurrentTimerInterval(userId);

		if (!timer || timer.state !== 'paused') {
			return {success: false, errorText: "No paused timer found"};
		}

		const result = await database.sql`
			UPDATE timer_interval
<<<<<<< HEAD
			SET state           = 'running',
				duration_paused = extract(epoch from ((now() - timer_start) -
													  make_interval(secs => coalesce(time_elapsed, 0) / 1000.0))
					+ make_interval(secs => coalesce(duration_paused, 0) / 1000.0)) * 1000.0,
				continued_at    = now()
=======
			SET state = 'running',
			    duration_paused = extract(epoch from ((now() - timer_start) - make_interval(secs => coalesce(time_elapsed, 0) / 1000.0))
			                                             + make_interval(secs => coalesce(duration_paused, 0) / 1000.0)) * 1000.0
>>>>>>> ec87ab8 (Refactor timer logic by removing unused variables and console logs, and streamline database interactions for timer state updates.)
			WHERE id = ${timer.id}
			RETURNING duration_paused;`;

		const newDurationPaused = result[0].duration_paused;
		return {success: true, newDurationPaused: newDurationPaused};
	}

};
