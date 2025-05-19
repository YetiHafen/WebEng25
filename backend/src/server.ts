import express from 'express';
import {engine} from 'express-handlebars';
import path, {dirname} from 'path';
import postgres from 'postgres';
import {initDb, sql} from './database';
import {fileURLToPath} from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

await initDb();

const defaultUser = await sql`SELECT id
							  FROM "user" LIMIT 1`;
const defaultUserId = defaultUser[0]?.id;
console.log("default user id", defaultUser);


const app = express();
const PORT = process.env.PORT || 3000;

app.engine('handlebars', engine());
app.set('view engine', 'handlebars');
app.set('views', path.join(__dirname, 'views'));

app.use(express.static(path.join(__dirname, 'public')))

app.get('/', (req, res) => {
	res.render("index", {
		username: defaultUserId,
	})
});

app.get('/list', (req, res) => {

});

app.get('/api/hello', (req, res) => {
	res.json({message: 'Hello from the server!'});
});


app.post('/api/timer/start', async (req, res) => {
	const json = {
		"duration": 25 * 60 * 1000,
	}

	const results = await sql`SELECT *
							  FROM work_session
							  WHERE `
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
