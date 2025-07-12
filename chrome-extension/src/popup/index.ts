import { Configuration, DefaultApi } from "../api-client";

let serverUrl = "https://reisegruppe-spezi.cloudnb.de";
//serverUrl = "http://localhost:3000"; // Use this for local development

const config = new Configuration({
	basePath: `${serverUrl}/api`,
});
const api= new DefaultApi(config);

// html elements
const timerCountdownText = document.getElementById('timer-countdown-text') as HTMLDivElement;
const timerInfoText = document.getElementById('timer-info-text') as HTMLDivElement;
const timerRing = document.getElementsByClassName("timer-ring")[0] as HTMLDivElement;

// timer variables
let timeLeft = 0;
let timerStart = 0;
let timePaused = 0;
let timeElapsed = 0;
let timerEnd = 0;
let timerCanceled = false;
let timerDuration = 0;
let timerType = "work"; // or "break"
let calculatedTimeElapsed = 0;
let timerState = "running";

// Timer controls

document.getElementById('timer-stop')?.addEventListener('click', async () => {
	console.log('Stopping timer');
	try {
		console.log('Stopping timer1');
		const response = await api.stopTimer();
		console.log('Stopping timer2');
		console.log('Timer stopped:', response);
	} catch (error) {
		console.error('Error stopping timer:', error);
	}
	loadTimer();
});

document.getElementById('timer-start-stop')?.addEventListener('click', async () => {
	await api.pauseContinueStartTimer({
		pauseContinueStartTimerRequest: {
			minutes: (document.getElementById('minutes') as HTMLInputElement).valueAsNumber,
			seconds: (document.getElementById('seconds') as HTMLInputElement).valueAsNumber,
			pauseMinutes: (document.getElementById('pauseMinutes') as HTMLInputElement).valueAsNumber,
			pauseSeconds: (document.getElementById('pauseSeconds') as HTMLInputElement).valueAsNumber
		}
	});
	loadTimer();
});

document.getElementById('settings')?.addEventListener('click', () => {
	document.getElementById('settings-popup')!.style.display = 'flex';
});

document.getElementById('settings-save')?.addEventListener('click', () => {
	document.getElementById('settings-popup')!.style.display = 'none';
});

document.querySelectorAll(".val-up").forEach(button => {
	button.addEventListener("click", () => {
		const input = button.parentElement!.querySelector("input");
		if (input) input.stepUp();
	});
});

document.querySelectorAll(".val-down").forEach(button => {
	button.addEventListener("click", () => {
		const input = button.parentElement!.querySelector("input");
		if (input) input.stepDown();
	});
});


async function checkLogin() {
	try {
		const res = await api.getStatus();
	}
	catch (error) {
		console.log(error)
		console.log("User is not logged in, redirecting to login page");
		chrome.tabs.create({ url: serverUrl });
		return;
	}
}

checkLogin()


async function loadTimer() {
	try {
		const timer = await api.getCurrentTimer();

		console.log('Current Timer:', timer);

		timerState = timer.state
		timerType = timer.type;
		timerDuration = timer.plannedDuration;
		timerStart = timer.timerStart;
		timePaused = timer.durationPaused || 0;
		timeElapsed = timer.timeElapsed || 0;

		timeLeft = timerDuration - timeElapsed - timePaused;

		calculateTimings();


		if (timer) {
			if (timer.state === 'running') {
				timerInfoText!.innerHTML = `${timer.type == 'work' ? "Arbeitsphase" : "Pause"} für ${formatDuration(timer.plannedDuration)} Minuten`;
			} else if (timer.state === 'paused') {
				timerInfoText!.innerHTML = `${timer.type == 'work' ? "Arbeitsphase" : "Pause"} pausiert`;
			}
		} else {
			timerInfoText!.innerHTML = "Kein Timer aktiv";
		}

		if (timerState === "running") {
			requestAnimationFrame(renderTimer);
		} else if (timerState === "paused") {
			timeLeft = timerDuration - calculatedTimeElapsed;
			updateTimerText(timeLeft);
			updateTimerRing(timeLeft, timerDuration);
		}
	} catch (error) {
		timerInfoText!.innerHTML = "Aktuell läuft kein Timer.";
		resetTimer();
	}
}

function renderTimer() {
	calculateTimings();
	timeLeft = timerDuration - calculatedTimeElapsed;

	const totalSeconds = Math.floor(timeLeft / 1000);
	const minutes = Math.floor(totalSeconds / 60);
	const seconds = totalSeconds % 60;

	const percentageElapsed = map(timeLeft, 0, timerDuration, 0, 360);

	updateTimerText(timeLeft);
	updateTimerRing(timeLeft, timerDuration);
	if (timeLeft > 0 && !timerCanceled) {
		requestAnimationFrame(renderTimer);
	} else {
		resetTimer();
		timerState = "done";
	}
}

function resetTimer() {
	timeLeft = 0;
	timerStart = 0;
	timerEnd = 0;
	timerCanceled = false;
	updateTimerRing(timerDuration, timerDuration);
	updateTimerText(timerDuration);

	timerRing.style.background = `conic-gradient(#232323 0deg 360deg,#232323 0deg 360deg)`
	timerCountdownText.innerHTML = `--:--`;
}

function updateTimerText(time: number) {
	const totalSeconds = Math.floor(time / 1000);
	const minutes = Math.floor(totalSeconds / 60);
	const seconds = totalSeconds % 60;

	timerCountdownText.innerHTML = `${minutes}:${seconds < 10 ? '0' + seconds : seconds}`;
}

function updateTimerRing(time: number, duration: number) {
	const percentageElapsed = map(time, 0, duration, 0, 360);

	let color = "#0084FF";
	if (timerType === "break") {
		color = "#FF9800";
	}
	if (timerState === "paused") {
		color = "#ff3636";
	}

	const deg = percentageElapsed;
	timerRing.style.background = `conic-gradient(${color} 0deg ${deg}deg,#232323 ${deg}deg 360deg)`
}

function map(value: number, in_min: number, in_max: number, out_min: number, out_max: number): number {
	return (value - in_min) * (out_max - out_min) / (in_max - in_min) + out_min;
}

function calculateTimings() {
	const now = Date.now();

	if (timerState === "running") {
		calculatedTimeElapsed = (now - timerStart - timePaused);
	}
	else if (timerState === "paused") {
		calculatedTimeElapsed = timeElapsed - timePaused;
	}
}

loadTimer()

function formatDuration(duration: number): string {
	const minutes = Math.floor(duration / 60000);
	const seconds = Math.floor((duration % 60000) / 1000);
	return `${String('0' + minutes).slice(-2)}:${String('0' + seconds).slice(-2)}`;
}


