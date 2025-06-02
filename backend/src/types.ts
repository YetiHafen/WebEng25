export type User = {
	id: string;
	name: string;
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
