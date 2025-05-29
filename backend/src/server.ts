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
import fetch from 'node-fetch';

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

	const result = await database.sql`SELECT TI.id, WS.user_id FROM work_session WS, timer_interval TI, "user" US WHERE US.id = WS.user_id AND WS.id = TI.work_session_id ORDER BY TI.timer_start DESC`;

	console.log("result", result);

	for (const row of result) {
		const durationPaused = row.duration_paused || 0;

		row.duration_paused_formatted = utils.formatDuration(durationPaused);
		row.planned_duration_formatted = utils.formatDuration(row.planned_duration);
	}

	res.render("history", {
		username: req.user.name,
		history: result,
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

	const minutes = parseInt(req.body.minutes);
	const seconds = parseInt(req.body.seconds);

	const duration = (minutes * 60 + seconds) * 1000;

	await fetch(`http://localhost:${PORT}/api/timer/start`, {
		method: 'POST',
		headers: {
			'Content-Type': 'application/json',
		},
		body: JSON.stringify({
			duration: duration
		})
	});
	res.redirect('/');
});

app.post('/timer/stop', async (req, res) => {
	if (!req.user) {
		res.status(401).send("Not Authenticated");
		return;
	}

	await fetch(`http://localhost${PORT}/api/timer/stop`, {
		method: 'POST',
		headers: {
			'Content-Type': 'application/json',
		},
	})

	console.log(req.body);
	res.redirect('/');
});

app.post('/timer/pausecontinue', async (req, res) => {
	if (!req.user) {
		res.status(401).send("Not Authenticated");
		return;
	}

	await database.updatePendingTimers(req.user.id);
	const timer = await database.getCurrentTimerInterval(req.user.id);

	if (timer) {
		if (timer.state === 'running') {
			await fetch(`http://localhost:${PORT}/api/timer/pause`, {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
				},
			});
		}
		else if (timer.state === 'paused') {
			await fetch(`http://localhost:${PORT}/api/timer/continue`, {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
				},
			});
		}
	}

	console.log(req.body);
	res.redirect('/');
});

// API Endpoints
// timer
app.get('/api/timer/list', api.listTimers)
app.get('/api/timer/current', api.currentTimer);

app.post('/api/timer/start', api.startTimer);
app.post('/api/timer/stop', api.stopTimer);
app.post('/api/timer/pause', api.pauseTimer);
app.post('/api/timer/continue', api.continueTimer);


// history
app.get('/api/history/list', api.listHistory);
app.post('/api/history/clear', api.clearHistory)



app.listen(PORT, () => {
	console.log(`server is listening on port ${PORT}`)
})
