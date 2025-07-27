import { IdToken, JwksResponse, OIDCConfig, User } from "./types.ts";
import database from "./database.ts";

export abstract class CachedService<T> {
	private _data?: T;
	private _timeUpdated: number = 0;
	private readonly _maxAge: number;

	/**
	 * @param maxAge the maximum age of the date in seconds
	 */
	constructor(maxAge: number) {
		this._maxAge = maxAge * 1000;
	}

	abstract provideData(): Promise<T>;

	public async getData(maxAge = this._maxAge): Promise<T> {
		const age = new Date().getTime() - this._timeUpdated;

		if (this._data && age < this._maxAge) return this._data;

		this._data = await this.provideData();
		this._timeUpdated = new Date().getTime();
		return this._data;
	}
}

class Env {
	public readonly PORT: number;
	public readonly DB_HOST: string;
	public readonly DB_PORT: number;
	public readonly DB_USER: string;
	public readonly DB_PASSWORD: string;
	public readonly DB: string;
	public readonly OPENID_CONFIG_URL: string;
	public readonly OAUTH_CLIENT_ID: string;
	public readonly OAUTH_CLIENT_SECRET: string;

	constructor() {
		this.PORT = process.env.PORT ? parseInt(process.env.PORT) : 3000;
		this.DB_HOST = process.env.DB_HOST || "postgres";
		this.DB_PORT = process.env.DB_PORT ? parseInt(process.env.DB_PORT) : 5432;
		this.DB_USER = process.env.DB_USER || "postgres";
		this.DB_PASSWORD = process.env.DB_PASSWORD || "postgres";
		this.DB = process.env.DB || "postgres";
		this.OPENID_CONFIG_URL =
			process.env.OPENID_CONFIG_URL ||
			(() => {
				throw new Error("OPENID_CONFIG_URL not set");
			})();
		this.OAUTH_CLIENT_ID =
			process.env.OAUTH_CLIENT_ID ||
			(() => {
				throw new Error("OAUTH_CLIENT_ID not set");
			})();
		this.OAUTH_CLIENT_SECRET =
			process.env.OAUTH_CLIENT_SECRET ||
			(() => {
				throw new Error("OAUTH_CLIENT_SECRET not set");
			})();
	}
}

export const env = new Env();

class OIDCConfigService extends CachedService<OIDCConfig> {
	async provideData(): Promise<OIDCConfig> {
		return (await (await fetch(env.OPENID_CONFIG_URL)).json()) as any;
	}
}

export const oidcConfigService = new OIDCConfigService(60);

class JwksService extends CachedService<JwksResponse> {
	async provideData(): Promise<JwksResponse> {
		const config = await oidcConfigService.getData();
		return (await (await fetch(config.jwks_uri)).json()) as JwksResponse;
	}
}

export const jwksService = new JwksService(60);

class UserService {
	private users: Map<string, CachedService<User | null>> = new Map<
		string,
		CachedService<User | null>
	>();

	private createCachedUser(id: string): CachedService<User | null> {
		return new (class extends CachedService<User | null> {
			async provideData(): Promise<User | null> {
				const config = await oidcConfigService.getData();
				const userinfo_endpoint = config.userinfo_endpoint;
				const token = await getAccessToken(id);
				if (!token) return null;
				const res = await fetch(userinfo_endpoint, {
					headers: {
						Authorization: "Bearer " + token,
					},
				});

				let data = (await res.json()) as User & IdToken;
				data.id = data.sub;
				return data;
			}
		})(10);
	}

	public async getUser(id: string): Promise<User | null> {
		if (this.users.has(id)) return this.users.get(id)?.getData() ?? null;
		const cachedUser = this.createCachedUser(id);
		this.users.set(id, cachedUser);
		return cachedUser.getData();
	}
}

export const userService = new UserService();

async function getAccessToken(userId: string): Promise<string | null> {
	const res = await database.sql`SELECT * FROM "user" WHERE id = ${userId}`;
	const data = res[0] as {
		id: string;
		access_token?: string;
		refresh_token?: string;
	};
	return data.access_token ?? null;
}
