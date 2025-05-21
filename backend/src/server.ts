import express from 'express';
import expressHandlebars from 'express-handlebars';
import path, {dirname} from 'path';
import postgres from 'postgres';
import database from './database';
import {fileURLToPath} from 'url';
import { HelperOptions } from 'handlebars';
import utils from './utils';
import { ITimerInterval } from './types';

declare global {
	namespace Express {
		interface Request {
			user: {
				id: string;
				username: string;
			}
		}
	}
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

await database.initDb();

const defaultUser = await database.sql`SELECT id
							  FROM "user" LIMIT 1`;
const defaultUserId = defaultUser[0]?.id;
console.log("default user id", defaultUser);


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

app.use(express.static(path.join(__dirname, 'public')))

app.use((req, res, next) => {
	req.user = {
		id: defaultUserId,
		username: "default",
	};
	next();
});

app.get('/', async (req, res) => {

	console.log("user id", req.user.id);
	
	const timer = await database.getCurrentTimerInterval(req.user.id);

	res.render("index", {
		username: defaultUserId,
		timer: timer,
	})
});

app.get('/history', async (req, res) => {

	const result = await database.sql`SELECT * FROM work_session WS, timer_interval TI, "user" US WHERE US.id = WS.user_id AND WS.id = TI.work_session_id ORDER BY TI.timer_start`;

	console.log("result", result);

	res.render("history", {
		username: defaultUserId,
		history: result,
	});
});

app.get('/list', (req, res) => {

});

app.get('/api/hello', (req, res) => {
	res.json({message: `Hello from the server! Your user id is ${req.user.id} and username is ${req.user.username}`});
});


app.post('/api/timer/start', async (req, res) => {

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
	await database.sql`UPDATE timer_interval SET timer_end = now(), running = false WHERE work_session_id = ${defaultUserId} AND running = true`;
});

app.post('/api/timer/pause', async (req, res) => {

	const result = await database.sql`SELECT * FROM timer_interval WHERE running = true LIMIT 1`;
	if (result.length === 0) {
		res.status(400).json({error: "No running timer found"});
		return;
	}

	await database.sql`UPDATE timer_interval SET running = false WHERE`
});

app.post('/api/timer/continue', (req, res) => {

});

app.listen(PORT, () => {
	console.log(`server is listening on port ${PORT}`)
})
