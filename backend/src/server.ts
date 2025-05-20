import express from 'express';
import expressHandlebars from 'express-handlebars';
import path, {dirname} from 'path';
import postgres from 'postgres';
import {initDb, sql} from './database';
import {fileURLToPath} from 'url';
import { HelperOptions } from 'handlebars';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

await initDb();

const defaultUser = await sql`SELECT id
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

app.get('/', (req, res) => {
	res.render("index", {
		username: defaultUserId,
	})
});

app.get('/history', async (req, res) => {

	const result = await sql`SELECT * FROM work_session WS, timer_interval TI, "user" US WHERE US.id = WS.user_id AND WS.id = TI.work_session_id ORDER BY TI.timer_start`;

	console.log("result", result);

	res.render("history", {
		username: defaultUserId,
		history: result,
	});
});

app.get('/list', (req, res) => {

});

app.get('/api/hello', (req, res) => {
	res.json({message: 'Hello from the server!'});
});


app.post('/api/timer/start', async (req, res) => {
	await req.body;
	console.log("start timer", req.body);
	const duration = JSON.parse(req.body).duration;

	const result = await sql`SELECT * FROM "user" US, work_session WS WHERE US.id = WS.user_id`

	await sql`INSERT INTO timer_interval (work_session_id, type, timer_start, planned_duration, session_index) VALUES (${result[0].id}, 'work', now(), ${duration}, 0)`;

});

app.post('/api/timer/stop', (req, res) => {

});

app.post('/api/timer/pause', (req, res) => {

});

app.post('/api/timer/continue', (req, res) => {

});

app.listen(PORT, () => {
	console.log(`server is listening on port ${PORT}`)
})
