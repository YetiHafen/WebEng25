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

export default {
    datetimeToLocal: datetimeToLocal,
    datetimeToUTC: datetimeToUTC,
    parseDbTimeToLocal: parseDbTimeToLocal,
    dbTimeToLocalUnix: dbTimeToLocalUnix,
};
