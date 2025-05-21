import express from "express";
import database from "./database";


export default {
	determineUser: async function(req: express.Request, res: express.Response, next: express.NextFunction) {
		const defaultUser = await database.sql`SELECT id FROM "user" LIMIT 1`;
		const defaultUserId = defaultUser[0]?.id;

		if(defaultUserId) {
			req.user = {
				name: "Default User",
				id: defaultUserId,
			};
		}
		next();
	}
}
