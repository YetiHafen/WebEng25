import express from 'express';
import expressHandlebars from 'express-handlebars';
import path, {dirname} from 'path';
import database from './database';
import {fileURLToPath} from 'url';
import { HelperOptions } from 'handlebars';
import utils from './utils';
import auth from "./auth";
import bodyParser from 'body-parser';
import api from './api';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

await database.initDb();


const app = express();
const PORT = process.env.PORT || 3000;

const hbs = expressHandlebars.create({
	helpers: {
		// equals
		equals: function (a: any, b: any, options: HelperOptions) {
			if (a === b) {
				return options.fn(this);
			} else {
				return options.inverse(this);
			}
		},
	},
});

app.engine('handlebars', hbs.engine);
app.set('view engine', 'handlebars');
app.set('views', path.join(__dirname, 'views'));

app.use((req, res, next) => {
	res.header("Access-Control-Allow-Origin", "*");
    res.header("Access-Control-Allow-Headers", "Origin, X-Requested-With, Content-Type, Accept");
	next();
})
app.use(bodyParser.urlencoded({ extended: true }))
app.use(bodyParser.json())
app.use(express.static(path.join(__dirname, 'public')))
app.use(auth.determineUser);

app.get('/', async (req, res) => {
	console.log("user id", req.user?.id);
	if(!req.user) {
		res.status(401).send("Not Authenticated");
		return;
	}

	await database.updatePendingTimers(req.user.id);

	const timer = await database.getCurrentTimerInterval(req.user.id);

	res.render("index", {
		username: req.user?.name ?? "default",
		active: timer ? true : false,
		timer: timer,
	});
});

app.get('/history', async (req, res) => {


	if(!req.user) {
		res.status(401).send("Not Authenticated");
		return;
	}

	await database.updatePendingTimers(req.user.id);

	const result = await database.sql`SELECT * FROM work_session WS, timer_interval TI, "user" US WHERE US.id = WS.user_id AND WS.id = TI.work_session_id ORDER BY TI.timer_start DESC`;

	console.log("result", result);

	res.render("history", {
		username: req.user?.name ?? "default",
		history: result,
	});
});

app.get('/list', (req, res) => {

});

app.get('/api/hello', api.hello);

app.get('/api/timer/list', api.listTimers)
app.get('/api/timer/current', api.currentTimer);

app.post('/api/timer/start', api.startTimer);
app.post('/api/timer/stop', api.stopTimer);
app.post('/api/timer/pause', api.pauseTimer);
app.post('/api/timer/continue', api.continueTimer);

app.post('/api/history/clear', api.clearHistory)

app.post('/api/timer/start2', async (req, res) => {

	if(!req.user) {
		res.status(401).send("Not Authenticated");
		return;
	}

	const duration = 25 * 60 * 1000;
	const result = await database.sql`SELECT * FROM "user" US, work_session WS WHERE US.id = WS.user_id`

	//const runningTimers = await database.sql`SELECT * FROM timer_interval TI, work_session WS WHERE TI.work_session_id = WS.id AND WS.user_id = ${req.user.id} AND running = true`;


	let runningTimers = await database.getRunningTimers(req.user.id);
	console.log("running timers", runningTimers);
	// check for running times and stop them if time is up
	if (runningTimers.length > 0) {
		for (const timer of runningTimers) {
			const now = utils.datetimeToUTC(new Date());
			const elapsed = now.getTime() - timer.timer_start;
			if (elapsed > timer.planned_duration) {
				await database.sql`UPDATE timer_interval SET running = false WHERE id = ${timer.id}`;
			}
		}
	}
	
	runningTimers = await database.getRunningTimers(req.user.id);

	if (runningTimers.length > 0) {
		res.status(400).json({error: "Timer already running"});
		return;
	}

	await database.sql`INSERT INTO timer_interval (work_session_id, type, timer_start, planned_duration, session_index, running) VALUES (${result[0].id}, 'work', now(), ${duration}, 0, true)`;
});

app.post('/api/timer/stop', async (req, res) => {
	if(!req.user) {
		res.status(401).send("Not Authenticated");
		return;
	}
	await database.sql`UPDATE timer_interval SET timer_end = now(), running = false WHERE work_session_id = ${req.user.id} AND state = 'running'`;
});

app.post('/api/timer/continue', (req, res) => {
	if(!req.user) {
		res.status(401).send("Not Authenticated");
		return;
	}

	database.sql`UPDATE timer_interval SET state = 'running', timer_start = now() WHERE state = 'paused' AND work_session_id = ${req.user.id}`;

	res.json({message: "Timer continued"});
});

app.listen(PORT, () => {
	console.log(`server is listening on port ${PORT}`)
})
