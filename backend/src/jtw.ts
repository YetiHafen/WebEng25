import crypto from "node:crypto";
import utils from "./utils";
import {JwksResponse, User, IdToken} from "./types";

if(!process.env.OPENID_CONFIG_URL) throw new Error("OPENID_CONFIG_URL not set");
const OPENID_CONFIG_URL = process.env.OPENID_CONFIG_URL;

export default {

	decodeToken: async (token: string): Promise<User & IdToken | null>  => {
		const [encodedHeader, encodedPayload, signature] = token.split('.');

		let header: any;
		let payload: any;

		try {
			header = JSON.parse(Buffer.from(encodedHeader, "base64url").toString());
			payload = JSON.parse(Buffer.from(encodedPayload, "base64url").toString());
		} catch {
			return null;
		}

		if(header.alg !== 'RS256') return null;
		if(header.typ !== 'JWT') return null;

		const signatureBuffer = Buffer.from(signature, 'base64url');

		const key = await getSigningKey(header.kid);

		if(!key) {
			console.log("error no key");
			return null;
		}

		const verify = crypto.createVerify('RSA-SHA256');
		verify.update(`${encodedHeader}.${encodedPayload}`);

		if(verify.verify(key, signatureBuffer)) {
			let data = payload as User & IdToken;
			data.id = payload.sub;
			// verify token is not expired
			if(new Date(data.exp * 1000).getTime() < new Date().getTime()) return null;
			return data;
		}
		return null;
	}

}

async function getSigningKey(keyId: string): Promise<string | null> {
	const config = await utils.getOpenIdConfig(OPENID_CONFIG_URL);
	const jwks_uri: string = config.jwks_uri;

	const response = await fetch(jwks_uri);
	const keys = (await response.json() as JwksResponse).keys;

	for(const key of keys) {
		if(key.alg === 'RS256' && key.use === 'sig' && key.kid === keyId) {
			return crypto.createPublicKey({ key: key, format: 'jwk'}).export({
				format: 'pem',
				type: 'spki'
			}).toString();
		}
	}
	return null;
}
