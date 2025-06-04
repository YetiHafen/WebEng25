export type User = {
	id: string;
	name?: string;
	perferred_username: string;
	given_name?: string;
	family_name?: string;
	email?: string;
	email_verified: boolean;
}

export type AccessToken = {
	exp: number;
	iat: number;
	auth_time: number;
	jti: string;
	iss: string;
	aud: string;
	sub: string;
	typ: 'Bearer';
	azp: string;
	sid: string;
	acr: string;
	allowed_origins: string[];
	realm_access: {
		roles: string[]
	};
	resource_access: {
		roles: string[]
	};
	scope: string;
}

export type IdToken = {
	exp: number;
	iat: number;
	auth_time: number;
	jti: string;
	iss: string;
	aud: string;
	sub: string;
	typ: 'ID';
	azp: string;
	sid: string;
	at_hash: string;
	acr: string;
	email_verified: boolean;
	name: string;
	preferred_username: string;
	given_name: string;
	family_name: string;
	email: string;
}

export type OldTimerInterval = {
	id: string;
	workSession: WorkSession;
	type: 'work' | 'break';
	start: number;
	end: number;
	plannedDuration: number;
	phaseIndex: number;
}

export interface ITimerInterval {
	id: string;
	work_session_id: string;
	type: 'work' | 'break';
	timer_start: number;
	timer_end?: number;
	planned_duration: number;
	session_index: number;
	notes?: string;
	state: 'paused' | 'running' | 'done';
	time_elapsed: number;
	duration_paused: number;
	paused_at?: number;
	continued_at?: number;
}

export type WorkSession = {
	id: string;
	user: User;
}

export type OpenIdConfig = {
	issuer: string;
	authorization_endpoint: string;
	token_endpoint: string;
	introspection_endpoint: string;
	userinfo_endpoint: string;
	end_session_endpoint: string;
	frontchannel_logout_session_supported: boolean;
	frontchannel_logout_supported: boolean;
	jwks_uri: string;
	check_session_iframe: string;
	grant_types_supported: string[];
	acr_values_supported: string[];
	response_types_supported: string[];
	subject_types_supported: string[];
	prompt_values_supported: string[];
	id_token_signing_alg_values_supported: string[];
	id_token_encryption_alg_values_supported: string[];
	id_token_encryption_enc_values_supported: string[];
	userinfo_signing_alg_values_supported: string[];
	userinfo_encryption_alg_values_supported: string[];
	userinfo_encryption_enc_values_supported: string[];
	request_object_signing_alg_values_supported: string[];
	request_object_encryption_alg_values_supported: string[];
	request_object_encryption_enc_values_supported: string[];
	response_modes_supported: string[];
	registration_endpoint: string;
	token_endpoint_auth_methods_supported: string[];
	token_endpoint_auth_signing_alg_values_supported: string[];
	introspection_endpoint_auth_methods_supported: string[];
	introspection_endpoint_auth_signing_alg_values_supported: string[];
	authorization_signing_alg_values_supported: string[];
	authorization_encryption_alg_values_supported: string[];
	authorization_encryption_enc_values_supported: string[];
	claims_supported: string[];
	claim_types_supported: string[];
	claims_parameter_supported: boolean;
	scopes_supported: string[];
	request_parameter_supported: boolean;
	request_uri_parameter_supported: boolean;
	require_request_uri_registration: boolean;
	code_challenge_methods_supported: string[];
	tls_client_certificate_bound_access_tokens: boolean;
	revocation_endpoint: string;
	revocation_endpoint_auth_methods_supported: string[];
	revocation_endpoint_auth_signing_alg_values_supported: string[];
	backchannel_logout_supported: boolean;
	backchannel_logout_session_supported: boolean;
	device_authorization_endpoint: string;
	backchannel_token_delivery_modes_supported: string[];
	backchannel_authentication_endpoint: string;
	backchannel_authentication_request_signing_alg_values_supported: string[];
	require_pushed_authorization_requests: boolean;
	pushed_authorization_request_endpoint: string;
	mtls_endpoint_aliases: {
		token_endpoint: string;
		userinfo_endpoint: string;
		revocation_endpoint: string;
		introspection_endpoint: string;
		device_authorization_endpoint: string;
	}
	authorization_response_iss_parameter_supported: boolean;
}

export type TokenResponse = {
	access_token: string;
	expires_in: number;
	refresh_expires_in: number;
	refresh_token: string;
	token_type: string;
	id_token: string;
	session_state: string;
	scope: string;
}

export type JwksResponse = {
	keys: {
		kid: string,
		kty: string,
		alg: string,
		use: 'sig' | 'enc',
		x5c: string[],
		x5t: string,
		x5tS256: string,
		n: string,
		e: string,
	}[];
}
