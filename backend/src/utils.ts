import {OpenIdConfig} from "./types";

function datetimeToLocal(fromDate: Date): Date {
    return new Date(
        fromDate.getUTCFullYear(),
        fromDate.getUTCMonth(),
        fromDate.getUTCDate(),
        fromDate.getUTCHours(),
        fromDate.getUTCMinutes(),
        fromDate.getUTCSeconds(),
        fromDate.getUTCMilliseconds(),
  )
}

function datetimeToUTC(fromDate: Date): Date {
    return new Date(Date.UTC(
    fromDate.getFullYear(),
    fromDate.getMonth(),
    fromDate.getDate(),
    fromDate.getHours(),
    fromDate.getMinutes(),
    fromDate.getSeconds(),
    fromDate.getMilliseconds(),
  ))
}

function parseDbTimeToLocal(dbTime: string): Date {
    return datetimeToLocal(new Date(dbTime));
}

function dbTimeToLocalUnix(dbTime: string): number {
    return parseDbTimeToLocal(dbTime).getTime();
}

function formatDuration(duration: number): string {
	const minutes = Math.floor(duration / 60000);
	const seconds = Math.floor((duration % 60000) / 1000);
	return `${String('0' + minutes).slice(-2)}:${String('0' + seconds).slice(-2)}`;
}

function b64encode(str: string): string {
	const buf = Buffer.from(str, 'utf-8');
	return buf.toString('base64');
}

function b64decode(str: string): string {
	const buf = Buffer.from(str, 'base64');
	return buf.toString('utf-8');
}

async function getOpenIdConfig(url: string): Promise<OpenIdConfig> {
	const response = await fetch(url);
	return await response.json() as any;
}

export default {
    datetimeToLocal: datetimeToLocal,
    datetimeToUTC: datetimeToUTC,
    parseDbTimeToLocal: parseDbTimeToLocal,
    dbTimeToLocalUnix: dbTimeToLocalUnix,
	formatDuration: formatDuration,
	b64encode: b64encode,
	b64decode: b64decode,
	getOpenIdConfig: getOpenIdConfig,
};
