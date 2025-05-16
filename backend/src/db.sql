DO $$ BEGIN
    CREATE TYPE interval_type AS ENUM ('work', 'break');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

CREATE TABLE IF NOT EXISTS "user"
(
    id uuid
        primary key default gen_random_uuid()
);


CREATE TABLE IF NOT EXISTS work_session
(
    id      uuid
        primary key,
    user_id uuid
        references "user"
);

CREATE TABLE IF NOT EXISTS timer_interval
(
    id               uuid
        primary key,
    work_session_id  uuid not null
        references work_session,
    type             interval_type,
    timer_start      timestamp,
    timer_end        timestamp,
    planned_duration interval,
    sessionIndex     integer,
    notes            text
);