import express from 'express';
import expressHandlebars from 'express-handlebars';
import path, {dirname} from 'path';
import database from './database.ts';
import {fileURLToPath} from 'url';
import { HelperOptions } from 'handlebars';
import utils from './utils.ts';
import auth from "./auth.ts";
import bodyParser from 'body-parser';
import api from './api.ts';
import timer from "./timer.ts";
import cookieParser from "cookie-parser";
import handlebarshelpers from './handlebarshelpers.ts';
import {env} from "./services.ts";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

await database.initDb();


const app = express();

const hbs = expressHandlebars.create({
	helpers: handlebarshelpers,
});

app.engine('handlebars', hbs.engine);
app.set('view engine', 'handlebars');
app.set('views', path.join(__dirname, 'views'));

app.use((req, res, next) => {
	res.header("Access-Control-Allow-Origin", "*");
    res.header("Access-Control-Allow-Headers", "Origin, X-Requested-With, Content-Type, Accept");
	next();
})
app.use(cookieParser());
app.use(bodyParser.urlencoded({ extended: true }))
app.use(bodyParser.json())
app.use(express.static(path.join(__dirname, 'public')))
app.use(auth.determineUser);

app.get('/oauth/callback', auth.oauthCallback);

app.get('/', async (req, res) => {
	if(!req.user) {
		res.status(401).send("Not Authenticated");
		return;
	}

	await database.updatePendingTimers(req.user.id);

	const timer = await database.getCurrentTimerInterval(req.user.id);

	let notes = "";

	let timerInfoText = "";

	if (timer) {
		if (timer.state === 'running') {
			timerInfoText = `${timer.type == 'work' ? "Arbeitsphase" : "Pause"} für ${utils.formatDuration(timer.planned_duration)} Minuten`;
		} else if (timer.state === 'paused') {
			timerInfoText = `${timer.type == 'work' ? "Arbeitsphase" : "Pause"} pausiert`;
		}

		const timersInSession = await database.getTimersInSession(timer.work_session_id);

		if (timersInSession.length > 0) {
			const previousTimer = timersInSession[1];
			if (previousTimer.type === 'work') {
				notes = previousTimer.notes || "";
			}
		}

	} else {
		timerInfoText = "Kein Timer aktiv";
	}


	res.render("index", {
		username: req.user.preferred_username,
		active: timer ? true : false,
		timer: timer,
		timerInfoText: timerInfoText,
		notes: notes,
	});
});

app.get('/history', async (req, res) => {


	if(!req.user) {
		res.status(401).send("Not Authenticated");
		return;
	}

	await database.updatePendingTimers(req.user.id);

	const workSessions = await database.sql`SELECT WS.id FROM work_session WS, timer_interval TI WHERE TI.work_session_id = WS.id AND WS.user_id = ${req.user.id} ORDER BY TI.timer_start DESC`;

	if (workSessions.length === 0) {
		res.render("history", {
			username: req.user.preferred_username,
			history: [],
		});
		return;
	}

	let sessionList: any = {};

	

	for (const session of workSessions) {
		const timerIntervals = await database.sql`SELECT * FROM timer_interval WHERE work_session_id = ${session.id} ORDER BY timer_start DESC`;

		if (timerIntervals.length > 0) {
			sessionList[session.id] = {
				id: session.id,
				timer_intervals: timerIntervals.map((ti: any) => ({
					id: ti.id,
					duration_paused: ti.duration_paused || 0,
					timer_start: ti.timer_start,
					timer_end: ti.timer_end,
					planned_duration: ti.planned_duration,
					session_index: ti.session_index,
					notes: ti.notes || "",
					state: ti.state,
					type: ti.type,
					duration_paused_formatted: utils.formatDuration(ti.duration_paused || 0),
					planned_duration_formatted: utils.formatDuration(ti.planned_duration),
					actual_duration: ti.timer_end ? utils.formatDuration(new Date(ti.timer_end + 'Z').getTime() - new Date(ti.timer_start + 'Z').getTime() - ti.duration_paused) : "--:--",
				}))
			};
		}

		if (timerIntervals.length > 0) {

			let total_actual_duration = 0;
			let timer_intervals = timerIntervals.map((ti: any) => {

				let actual_duration = 0;
				if (ti.timer_end) {
					actual_duration = new Date(ti.timer_end + 'Z').getTime() - new Date(ti.timer_start + 'Z').getTime() - ti.duration_paused;
					total_actual_duration += actual_duration;
				} 

				return {
					id: ti.id,
					duration_paused: ti.duration_paused || 0,
					timer_start: ti.timer_start,
					timer_end: ti.timer_end,
					planned_duration: ti.planned_duration,
					session_index: ti.session_index,
					notes: ti.notes || "",
					state: ti.state,
					type: ti.type,
					duration_paused_formatted: utils.formatDuration(ti.duration_paused || 0),
					planned_duration_formatted: utils.formatDuration(ti.planned_duration),
					actual_duration: ti.timer_end ? utils.formatDuration(actual_duration) : "--:--",
				}
			})

			sessionList[session.id] = {
				id: session.id,
				timer_intervals: timer_intervals,
				total_actual_duration: utils.formatDuration(total_actual_duration),
			};
		}
	}


	const result = await database.sql`SELECT TI.id AS timer_interval_id, TI.duration_paused, TI.timer_start, TI.timer_end, TI.planned_duration, TI.session_index, TI.notes, TI.state, TI.type, WS.id as work_session_id, WS.user_id FROM work_session WS, timer_interval TI, "user" US WHERE US.id = ${req.user.id} AND US.id = WS.user_id AND WS.id = TI.work_session_id ORDER BY TI.timer_start DESC`;

	for (const row of result) {
		const durationPaused = row.duration_paused || 0;

		row.duration_paused_formatted = utils.formatDuration(durationPaused);
		row.planned_duration_formatted = utils.formatDuration(row.planned_duration);
	}

	res.render("history", {
		username: req.user.preferred_username,
		history: sessionList,
	});
});

app.get('/list', (req, res) => {

});

app.get('/api/hello', api.hello);

app.post('/timer/start', async (req, res) => {
	if (!req.user) {
		res.status(401).send("Not Authenticated");
		return;
	}

	if(!req.body) {
		res.status(400).send("No duration provided");
		return;
	}
	let duration: number;

	try {
		const minutes = parseInt(req.body.minutes);
		const seconds = parseInt(req.body.seconds);
		duration = (minutes * 60 + seconds) * 1000;

	} catch {
		res.status(400).send("Invalid duration provided");
		return;
	}

	await timer.startTimer(req.user.id, duration);
	res.redirect('/');
});

app.post('/timer/stop', async (req, res) => {
	if (!req.user) {
		res.status(401).send("Not Authenticated");
		return;
	}

	await timer.stopTimer(req.user.id);

	res.redirect('/');
});

app.post('/timer/pausecontinuestart', async (req, res) => {
	if (!req.user) {
		res.status(401).send("Not Authenticated");
		return;
	}

	let pauseDuration = 5 * 60 * 1000;

	await database.updatePendingTimers(req.user.id);
	const currentTimer = await database.getCurrentTimerInterval(req.user.id);

	if (currentTimer) {
		if (currentTimer.state === 'running') {
			await timer.pauseTimer(req.user.id);
		}
		else if (currentTimer.state === 'paused') {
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
			res.status(400).send("Invalid duration provided");
			return;
		}

		await timer.startTimer(req.user.id, duration, pauseDuration);
	}
	res.redirect('/');
});

app.post('/timer/notes', async (req, res) => {
	if (!req.user) {
		res.status(401).send("Not Authenticated");
		return;
	}
	await database.updatePendingTimers(req.user.id);

	const currentTimer = await database.getCurrentTimerInterval(req.user.id);

	if (!currentTimer) {
		res.status(400).send("No running timer found");
		return;
	}

	if (!req.body.notes) {
		res.status(400).redirect('/');
		return;
	}

	const timersInSession = await database.getTimersInSession(currentTimer.work_session_id);

	if (timersInSession.length > 0) {
		const previousTimer = timersInSession[1];
		if (previousTimer.type === 'work') {
			await database.sql`UPDATE timer_interval SET notes = ${req.body.notes} WHERE id = ${previousTimer.id}`;
		}
	}


	//await database.sql`UPDATE timer_interval SET notes = ${req.body.notes} WHERE id = ${currentTimer.id}`;

	res.redirect('/');
});

app.post('/history/clear', async (req, res) => {
	if (!req.user) {
		res.status(401).send("Not Authenticated");
		return;
	}

	await database.sql`DELETE FROM timer_interval WHERE work_session_id IN (SELECT id FROM work_session WHERE user_id = ${req.user.id})`;
	await database.sql`DELETE FROM work_session WHERE user_id = ${req.user.id}`;

	res.redirect('/history');
});

// API Endpoints
app.get('/api/status', (req, res) => {
	if (!req.user) {
		res.status(401).send("Not Authenticated");
		return;
	}

	res.json({
		status: "ok",
		user: {
			id: req.user.id,
			username: req.user.preferred_username,
		}
	});
})

// timer
app.get('/api/timer/list', api.listTimers)
app.get('/api/timer/current', api.currentTimer);

app.post('/api/timer/start', api.startTimer);
app.post('/api/timer/pausecontinuestart', api.pauseContinueStart);
app.post('/api/timer/stop', api.stopTimer);
app.post('/api/timer/pause', api.pauseTimer);
app.post('/api/timer/continue', api.continueTimer);


// history
app.get('/api/history/list', api.listHistory);
app.post('/api/history/clear', api.clearHistory)



app.listen(env.PORT, () => {
	console.log(`server is listening on port ${env.PORT}`)
})
