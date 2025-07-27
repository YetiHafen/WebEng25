import express from "express";
import { TokenResponse } from "./types.ts";
import utils from "./utils.ts";
import jtw from "./jwt.ts";
import database from "./database.ts";
import { env, oidcConfigService } from "./services.ts";

export default {
	determineUser: async function (
		req: express.Request,
		res: express.Response,
		next: express.NextFunction,
	) {
		// passthrough for oauth callback
		if (req.path === "/oauth/callback") {
			return next();
		}

		// identify user from token
		if (req.cookies.token) {
			const tokenData = await jtw.decodeToken(req.cookies.token);
			if (tokenData) {
				req.user = tokenData;
				await database.sql`INSERT INTO "user" (id) VALUES (${req.user.id}) ON CONFLICT DO NOTHING;`;
				return next();
			}
		}

		// redirect to auth provider
		const config = await oidcConfigService.getData();
		const auth_url: string = config.authorization_endpoint;

		const redirectUri = `${req.protocol}://${req.host}/oauth/callback`;

		if (req.path.includes("/api/")) {
			return next();
		}

		res.redirect(
			`${auth_url}?response_type=code&client_id=${env.OAUTH_CLIENT_ID}&redirect_uri=${encodeURIComponent(redirectUri)}&scope=openid`,
		);
	},

	oauthCallback: async (
		req: express.Request,
		res: express.Response,
		next: express.NextFunction,
	) => {
		const config = await oidcConfigService.getData();
		const token_url: string = config.token_endpoint;
		const response = await fetch(token_url, {
			method: "POST",
			headers: {
				"Content-Type": "application/x-www-form-urlencoded",
				Authorization:
					"Basic " +
					utils.b64encode(`${env.OAUTH_CLIENT_ID}:${env.OAUTH_CLIENT_SECRET}`),
			},
			body: new URLSearchParams({
				grant_type: "authorization_code",
				code: req.query.code as string,
				redirect_uri: `${req.protocol}://${req.host}/oauth/callback`,
				client_id: env.OAUTH_CLIENT_ID,
			}),
		});

		const tokenResponse = (await response.json()) as TokenResponse;

		const tokenData = await jtw.decodeToken(tokenResponse.id_token, true);
		if (tokenData) {
			await database.sql`
						INSERT INTO "user" (id, access_token, refresh_token)
						VALUES (${tokenData.id}, ${tokenResponse.access_token}, ${tokenResponse.refresh_token})
						ON CONFLICT (id) DO
						UPDATE SET access_token = ${tokenResponse.access_token}, refresh_token = ${tokenResponse.refresh_token};`;
		}

		res.setHeader(
			"Set-Cookie",
			`token=${tokenResponse.id_token}; HttpOnly; Path=/; Max-Age=${tokenResponse.expires_in};`,
		);
		res.redirect("/");
	},
};
