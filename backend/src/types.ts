

export type User = {
  id: string;
  name: string;
}

export type TimerInterval =  {
    id: string;
    workSession: WorkSession;
    type: 'work' | 'break';
    start: Date;
    end: Date;
    plannedDuration: number;
    phaseIndex: number;
}

export type WorkSession = {
    id: string;
    user: User;
}
