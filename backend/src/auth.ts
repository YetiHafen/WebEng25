import express from "express";
import {TokenResponse} from "./types";
import utils from "./utils";
import jtw from "./jtw";
import database from "./database";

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

		// identify user from token
		if (req.cookies.token) {
			const tokenData = await jtw.decodeToken(req.cookies.token);
			if(tokenData) {
				req.user = tokenData;
				await database.sql`INSERT INTO "user" (id) VALUES (${req.user.id}) ON CONFLICT DO NOTHING;`;
				return next();
			}
		}

		// redirect to auth provider
		const config = await utils.getOpenIdConfig(OPENID_CONFIG_URL);
		const auth_url: string = config.authorization_endpoint;

		const redirectUri = `${req.protocol}://${req.host}/oauth/callback`;

		res.redirect(`${auth_url}?response_type=code&client_id=${OAUTH_CLIENT_ID}&redirect_uri=${encodeURIComponent(redirectUri)}&scope=openid`);
	},

	oauthCallback: async (req: express.Request, res: express.Response, next: express.NextFunction) => {
		const config = await utils.getOpenIdConfig(OPENID_CONFIG_URL);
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

		const tokenResponse = await response.json() as TokenResponse;

		res.setHeader("Set-Cookie", `token=${tokenResponse.id_token}; HttpOnly; Path=/; Max-Age=${tokenResponse.expires_in};`);
		res.redirect("/");
	},
}
