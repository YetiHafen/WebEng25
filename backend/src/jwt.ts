import crypto from "node:crypto";
import { User, IdToken } from "./types.ts";
import { jwksService } from "./services.ts";

export default {
	decodeToken: async (
		token: string,
		skipVerify = false,
	): Promise<(User & IdToken) | null> => {
		const [encodedHeader, encodedPayload, signature] = token.split(".");

		let header: any;
		let payload: any;

		try {
			header = JSON.parse(Buffer.from(encodedHeader, "base64url").toString());
			payload = JSON.parse(Buffer.from(encodedPayload, "base64url").toString());
			payload.id = payload.sub;
		} catch {
			return null;
		}

		if (skipVerify) {
			return payload as User & IdToken;
		}

		if (header.alg !== "RS256") return null;
		if (header.typ !== "JWT") return null;

		const signatureBuffer = Buffer.from(signature, "base64url");

		const key = await getSigningKey(header.kid);

		if (!key) {
			console.log("error no key");
			return null;
		}

		const verify = crypto.createVerify("RSA-SHA256");
		verify.update(`${encodedHeader}.${encodedPayload}`);

		if (verify.verify(key, signatureBuffer)) {
			if (new Date(payload.exp * 1000).getTime() < new Date().getTime())
				return null;
			return payload as User & IdToken;
		}
		return null;
	},
};

async function getSigningKey(keyId: string): Promise<string | null> {
	const keys = (await jwksService.getData()).keys;

	for (const key of keys) {
		if (key.alg === "RS256" && key.use === "sig" && key.kid === keyId) {
			return crypto
				.createPublicKey({ key: key, format: "jwk" })
				.export({
					format: "pem",
					type: "spki",
				})
				.toString();
		}
	}
	return null;
}
