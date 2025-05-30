import express from "express";
import database from "./database";
import {OpenIdConfig} from "./types";
import utils from "./utils";

if(!process.env.OPENID_CONFIG_URL) throw new Error("OPENID_CONFIG_URL not set");
if(!process.env.OAUTH_CLIENT_ID) throw new Error("OAUTH_CLIENT_ID not set");
if(!process.env.OAUTH_CLIENT_SECRET) throw new Error("OAUTH_CLIENT_SECRET not set");

const OPENID_CONFIG_URL = process.env.OPENID_CONFIG_URL;
const OAUTH_CLIENT_ID = process.env.OAUTH_CLIENT_ID;
const OAUTH_CLIENT_SECRET = process.env.OAUTH_CLIENT_SECRET;


export default {
	determineUser: async function(req: express.Request, res: express.Response, next: express.NextFunction) {

		// passthrough for oauth callback
		if(req.path === '/oauth/callback') {
			return next();
		}

		// redirect to auth provider
		const config = await getOpenIdConfig();
		const auth_url: string = config.authorization_endpoint;

		const redirectUri = `${req.protocol}://${req.host}/oauth/callback`;

		res.redirect(`${auth_url}?response_type=code&client_id=pomodoro&redirect_uri=${encodeURIComponent(redirectUri)}&scope=email`);
		return;
		const defaultUser = await database.sql`SELECT id FROM "user" LIMIT 1`;
		const defaultUserId = defaultUser[0]?.id;

		if(defaultUserId) {
			req.user = {
				name: "Default User",
				id: defaultUserId,
			};
		}
		next();
	},

	oauthCallback: async (req: express.Request, res: express.Response, next: express.NextFunction) => {
		const config = await getOpenIdConfig();
		const token_url: string = config.token_endpoint;
		const response = await fetch(token_url, {
			method: 'POST',
			headers: {
				'Content-Type': 'application/x-www-form-urlencoded',
				'Authorization': 'Basic ' + utils.b64encode(`${OAUTH_CLIENT_ID}:${OAUTH_CLIENT_SECRET}`),
			},
			body: new URLSearchParams({
				grant_type: 'authorization_code',
				code: req.query.code as string,
				redirect_uri: `${req.protocol}://${req.host}/oauth/callback`,
				client_id: OAUTH_CLIENT_ID,
			})
		});

		console.log("token response: ", await response.json());
		res.send("asdf");
	},
}


async function getOpenIdConfig(): Promise<OpenIdConfig> {
	const response = await fetch(OPENID_CONFIG_URL);
	return await response.json() as any;
}
